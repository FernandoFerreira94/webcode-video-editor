import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { approve, remainingCost } from '../src/clone/order';
import { buildRehearsal, runClone, type PipelineDeps } from '../src/clone/pipeline';
import { estimate } from '../src/clone/pricing';
import { wordsFromAlignment } from '../src/clone/providers';
import { estimateWords, splitScript, suggestCard } from '../src/clone/script';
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

test('letras da ElevenLabs viram palavras com tempo', () => {
  const t = [0, 1, 2, 3, 4];
  assert.deepEqual(wordsFromAlignment({ characters: ['O', 'i', ' ', 'e', 'u'], character_start_times_seconds: t, character_end_times_seconds: t.map((x) => x + 1) }), [
    { text: 'Oi', start: 0, end: 2 },
    { text: 'eu', start: 3, end: 5 },
  ]);
});

test('pausa longa é cortada e etapa pronta custa zero', () => {
  const cuts = cutsFromWords([{ text: 'a', start: 0.2, end: 0.5 }, { text: 'b', start: 2, end: 2.4 }], 3);
  assert.equal(cuts.length, 2);
  const o = { script: scriptOf({ phrases: [{ text: SCRIPT, card: 'nenhum', motion: '' }] }), engine: 'heygen-avatar-6-turbo', voiceModel: 'eleven_multilingual_v2' } as const;
  assert.equal(estimate(o, undefined, { seconds: 8, video: true }).total, 0);
  assert.ok(estimate(o).total > 0);
});
