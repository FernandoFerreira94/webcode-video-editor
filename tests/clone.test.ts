import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { approve, remainingCost } from '../src/clone/order';
import { buildRehearsal, runClone, type PipelineDeps } from '../src/clone/pipeline';
import { estimate } from '../src/clone/pricing';
import { heygenVoice, wordsFromCharacters } from '../src/clone/providers';
import { estimateWords, restoreSpelling, splitScript, suggestCard, toSpoken } from '../src/clone/script';
import { createCloneStore, orderSchema, scriptOf } from '../src/clone/store';
import { cutsFromWords } from '../src/clone/template';

const SCRIPT = 'Eu gravo vídeos sem câmera. Não precisa de estúdio. Esse é o meu clone. Clica em saiba mais.';

/** Pasta temporária com um clone autorizado e um pedido ensaiado. */
const setup = async (budgetUsd = 3) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'clone-'));
  fs.mkdirSync(path.join(root, 'projects', 'anuncio'), { recursive: true });
  const clones = createCloneStore(root);
  const profile = await clones.createProfile({
    name: 'Teste',
    person: 'Pessoa de Teste',
    avatarId: 'av',
    voiceId: 'vz',
    consent: { name: 'termo.pdf', data: Buffer.from('ok') },
  });
  const order = orderSchema.parse({
    profileId: profile.id,
    budgetUsd,
    phrases: splitScript(SCRIPT).map((text, i) => ({ text, card: suggestCard(text, i) })),
  });
  const project = await buildRehearsal(root, 'anuncio', order, 'Anúncio');
  return { root, clones, profile, order, project };
};

/** Serviços falsos: contam as chamadas pagas e nunca saem para a rede. */
const fakes = (over: Partial<PipelineDeps['head']> = {}) => {
  const calls = { voice: 0, video: 0 };
  const deps: PipelineDeps = {
    voice: {
      speak: async ({ text }) => {
        calls.voice++;
        return { audio: Buffer.from('mp3'), words: estimateWords(text).map((w) => ({ ...w, start: w.start * 1.1, end: w.end * 1.1 })) };
      },
    },
    head: {
      start: async () => {
        calls.video++;
        return 'v1';
      },
      status: async () => ({ state: 'done', url: 'https://exemplo.test/v.mp4' }),
      ...over,
    },
    duration: () => 9,
    download: async (_url, file) => fs.writeFileSync(file, 'mp4'),
    wait: async () => {},
    onStep: () => {},
  };
  return { deps, calls };
};

test('roteiro vira frases, com card sugerido e sem comparativo inventado', () => {
  const phrases = splitScript(SCRIPT);
  assert.equal(phrases.length, 4);
  assert.deepEqual(phrases.map(suggestCard), ['visor', 'etapa', 'identidade', 'botao']);
});

test('ensaio monta o vídeo com estilo do anúncio, sem gastar', async () => {
  const { root, project } = await setup();
  assert.equal(project.style.preset, 'anuncio');
  assert.equal(project.captions.highlight, 'karaoke');
  assert.deepEqual(project.overlays.map((o) => o.type), ['adHud', 'adStep', 'adIdentity', 'adCta']);
  assert.equal(createCloneStore(root).readOrder('anuncio')!.spent.length, 0);
});

test('sem arquivo de consentimento não cadastra nem gera', async () => {
  const { root, clones, profile } = await setup();
  await assert.rejects(clones.createProfile({ name: 'X', person: 'Outra Pessoa' }), /consentimento/);
  fs.rmSync(path.join(root, 'clones', profile.id, profile.consent.file));
  assert.throws(() => approve(root, 'anuncio', 99), /consentimento/);
});

test('sem aprovação nenhuma chamada paga é feita', async () => {
  const { root } = await setup();
  const { deps, calls } = fakes();
  await assert.rejects(runClone(root, 'anuncio', deps), /aprovado/);
  assert.deepEqual(calls, { voice: 0, video: 0 });
});

test('aprovação recusa valor menor que o custo, NaN e teto estourado', async () => {
  const { root, order } = await setup();
  const { total } = remainingCost(root, 'anuncio', order);
  assert.throws(() => approve(root, 'anuncio', total - 0.01), /custo mudou/);
  assert.throws(() => approve(root, 'anuncio', NaN), /custo mudou/);
  const low = await setup(0.05);
  assert.throws(() => approve(low.root, 'anuncio', 99), /teto/);
});

test('gera uma vez; rodar de novo não paga de novo e a aprovação não se repete', async () => {
  const { root, clones } = await setup();
  const { deps, calls } = fakes();
  approve(root, 'anuncio', 99);
  const done = await runClone(root, 'anuncio', deps);
  assert.match(done.source!.src, /^media\/anuncio-.*\.mp4$/);
  assert.equal(done.overlays.length, 4);
  const after = clones.readOrder('anuncio')!;
  assert.equal(after.approvedUsd, 0);
  assert.equal(remainingCost(root, 'anuncio', after).total, 0);
  await runClone(root, 'anuncio', deps);
  assert.deepEqual(calls, { voice: 1, video: 1 });
});

test('queda durante a espera: retoma o mesmo vídeo sem cobrar outra vez', async () => {
  const { root } = await setup();
  approve(root, 'anuncio', 99);
  const broken = fakes({ status: async () => { throw new Error('rede caiu'); } });
  await assert.rejects(runClone(root, 'anuncio', broken.deps), /rede caiu/);
  const again = fakes();
  await runClone(root, 'anuncio', again.deps);
  assert.deepEqual(again.calls, { voice: 0, video: 0 });
});

test('oscilação curta da internet durante a espera não interrompe o vídeo já pago', async () => {
  const { root } = await setup();
  approve(root, 'anuncio', 99);
  const { deps, calls } = fakes();
  const status = deps.head.status;
  let drops = 3;
  deps.head.status = async (id) => {
    if (drops-- > 0) throw new Error('rede caiu');
    return status(id);
  };
  await runClone(root, 'anuncio', deps);
  assert.deepEqual(calls, { voice: 1, video: 1 });
});

/** Letras com tempo, uma a cada 0,1 s, como a HeyGen devolve. */
const charactersOf = (text: string) => [...text].map((c, i) => ({ text: c, start_time: i / 10, end_time: (i + 1) / 10 }));

test('letras da HeyGen viram palavras com tempo e pontuação', () => {
  assert.deepEqual(wordsFromCharacters(charactersOf('Oi, eu')), [
    { text: 'Oi,', start: 0, end: 0.3 },
    { text: 'eu', start: 0.4, end: 0.6 },
  ]);
});

test('a voz recebe a pronúncia e a legenda fica com a grafia certa', () => {
  const script = 'Uso o Claude Code, num arquivo chamado CLAUDE.md, com skills e hooks.';
  const spoken = toSpoken(script);
  assert.equal(spoken, 'Uso o Clôd Code, num arquivo chamado Clôd ponto MD, com squíls e ruks.');
  assert.equal(toSpoken('A Bubbly cuida. Comenta BUBBLY!'), 'A Bâbli cuida. Comenta Bâbli!');
  const heard = wordsFromCharacters(charactersOf(spoken));
  const words = restoreSpelling(script, heard);
  assert.equal(words.map((w) => w.text).join(' '), script);
  const md = words.find((w) => w.text === 'CLAUDE.md,')!;
  assert.equal(md.start, heard[7].start);
  assert.equal(md.end, heard[9].end);
  assert.throws(() => restoreSpelling(script, heard.slice(1)), /não batem/);
});

test('voz da HeyGen: pede tempos em português e baixa o áudio de novo se a rede falhar', async () => {
  process.env.HEYGEN_API_KEY ??= 'chave-de-teste';
  const sent: { url: string; body?: Record<string, unknown> }[] = [];
  let drops = 1;
  const fake = (async (url: string, init?: RequestInit) => {
    sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (init?.method === 'POST') return Response.json({ data: { audio_url: 'https://exemplo.test/voz.mp3', duration: 0.2, original_characters: charactersOf('Oi') } });
    if (drops-- > 0) throw new Error('rede caiu');
    return new Response('mp3');
  }) as typeof fetch;
  const made = await heygenVoice(fake).speak({ text: 'Oi', voiceId: 'vz', model: 'heygen-voice-1' });
  assert.equal(made.audio.toString(), 'mp3');
  assert.deepEqual(made.words, [{ text: 'Oi', start: 0, end: 0.2 }]);
  assert.equal(sent.filter((s) => s.body).length, 1);
  assert.match(sent[0].url, /\/v3\/models\/audio\/tts$/);
  assert.equal(sent[0].body!.language, 'pt');
  assert.equal(sent[0].body!.with_timestamps, true);
});

test('só a voz: gera e para; o vídeo precisa de outra aprovação', async () => {
  const { root, clones } = await setup();
  const { deps, calls } = fakes();
  approve(root, 'anuncio', 99, { onlyVoice: true });
  await runClone(root, 'anuncio', deps, { onlyVoice: true });
  assert.deepEqual(calls, { voice: 1, video: 0 });
  assert.deepEqual(clones.readOrder('anuncio')!.spent.map((s) => s.step), ['voz']);
  await assert.rejects(runClone(root, 'anuncio', deps), /aprovado/);
  approve(root, 'anuncio', 99);
  await runClone(root, 'anuncio', deps);
  assert.deepEqual(calls, { voice: 1, video: 1 });
});

test('pausa longa é cortada e etapa pronta custa zero', () => {
  const cuts = cutsFromWords([{ text: 'a', start: 0.2, end: 0.5 }, { text: 'b', start: 2, end: 2.4 }], 3);
  assert.equal(cuts.length, 2);
  const o = { script: scriptOf({ phrases: [{ text: SCRIPT, card: 'nenhum', motion: '' }] }), engine: 'heygen-avatar-6-turbo', voiceModel: 'heygen-voice-1' } as const;
  assert.equal(estimate(o, undefined, { seconds: 8, video: true }).total, 0);
  assert.ok(estimate(o).total > 0);
});
