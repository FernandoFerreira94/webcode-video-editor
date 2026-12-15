/**
 * Fluxo do clone: ensaio (grátis) → voz → vídeo → montagem.
 * Cada etapa paga deixa um recibo com a chave do que foi pedido: rodar de novo aproveita o que já existe,
 * e mudar o roteiro, a voz ou o avatar gera outra chave.
 */
import fs from 'node:fs';
import path from 'node:path';
import { projectSchema, type Project } from '../project/schema';
import { createProjectStore, ProjectError } from '../project/store';
import { outputWords } from '../project/time';
import { motionPrompt, videoKey, voiceKey, type VideoReceipt, type VoiceReceipt } from './order';
import { videoCost, voiceCost } from './pricing';
import type { TalkingHeadProvider, VideoStatus, VoiceProvider } from './providers';
import { estimateWords, restoreSpelling, toSpoken } from './script';
import { createCloneStore, scriptOf, spentUsd, type Order } from './store';
import { applyAdTemplate, cutsFromWords, retime } from './template';

const REHEARSAL_FACE = 'ensaio-rosto';
/** Monta o vídeo inteiro sem voz nem rosto gerados, com tempos estimados, para aprovar antes de pagar. */
export const buildRehearsal = async (root: string, name: string, order: Order, title: string): Promise<Project> => {
  const clones = createCloneStore(root);
  const profile = clones.readProfile(order.profileId);
  const script = scriptOf(order);
  const words = estimateWords(script);
  const base = projectSchema.parse({ meta: { title }, words, durationOverride: words[words.length - 1].end + 0.9 });
  const project = applyAdTemplate(base, { cards: order.phrases.map((p) => p.card), photo: profile.photo, clone: true });
  if (profile.photo) {
    project.overlays.unshift({
      id: REHEARSAL_FACE,
      type: 'imageCard',
      start: 0,
      end: project.durationOverride!,
      layer: 0,
      props: { src: profile.photo, style: 'fullscreen', kenBurns: false },
    });
  }
  await createProjectStore(root).write(name, project);
  clones.writeOrder(name, order);
  return project;
};

export type PipelineDeps = {
  voice: VoiceProvider;
  head: TalkingHeadProvider;
  duration: (file: string) => number;
  download: (url: string, file: string) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  onStep: (step: string) => void;
};

const POLL_MS = 10_000;
const MAX_POLLS = 360; // 1 hora
const MAX_OFFLINE = 30; // 5 minutos seguidos sem resposta

/** `onlyVoice` para depois da voz, para ouvir antes de pagar o vídeo. */
export const runClone = async (root: string, name: string, deps: PipelineDeps, { onlyVoice = false } = {}): Promise<Project> => {
  const clones = createCloneStore(root);
  let order = clones.readOrder(name);
  if (!order) throw new ProjectError('Monte o ensaio antes de gerar', 409);
  const profile = clones.readProfile(order.profileId);
  clones.requireConsent(profile);
  const prices = clones.prices();
  const script = scriptOf(order);

  // O que ainda pode ser gasto nesta rodada. A aprovação vale uma vez só.
  let allowance = order.approvedUsd;
  order = { ...order, approvedUsd: 0 };
  clones.writeOrder(name, order);
  const authorize = (usd: number, what: string) => {
    if (usd > allowance + 1e-9 || spentUsd(order!) + usd > order!.budgetUsd + 1e-9) {
      throw new ProjectError(`${what} custaria US$ ${usd.toFixed(2)}, mais do que foi aprovado. Confira o novo valor e confirme de novo.`, 409);
    }
  };
  const record = (step: 'voz' | 'video', usd: number) => {
    allowance -= usd;
    order = { ...order!, spent: [...order!.spent, { step, usd, at: new Date().toISOString() }] };
    clones.writeOrder(name, order);
  };

  // 1) voz
  const vKey = voiceKey(order, profile);
  let voice = clones.readReceipt<VoiceReceipt>(name, `voz-${vKey}.json`);
  if (!voice) {
    const usd = voiceCost(script, order.voiceModel, prices);
    authorize(usd, 'A voz');
    deps.onStep('Gerando a voz');
    const made = await deps.voice.speak({ text: toSpoken(script), voiceId: profile.voiceId, model: order.voiceModel });
    record('voz', usd);
    const audio = `voz-${vKey}.mp3`;
    const file = path.join(clones.workDir(name), audio);
    fs.writeFileSync(file, made.audio);
    voice = { seconds: deps.duration(file), words: restoreSpelling(script, made.words), audio };
    clones.writeReceipt(name, `voz-${vKey}.json`, voice);
  }

  if (onlyVoice) return (await createProjectStore(root).read(name)).project;

  // 2) vídeo
  const hKey = videoKey(order, profile);
  const receiptFile = `video-${hKey}.json`;
  let video = clones.readReceipt<VideoReceipt>(name, receiptFile);
  if (!video || video.failed) {
    const usd = videoCost(voice.seconds, order.engine, prices);
    authorize(usd, 'O vídeo');
    deps.onStep('Enviando a voz para a HeyGen');
    const attempt = (video?.attempt ?? 0) + 1;
    const videoId = await deps.head.start({
      audio: fs.readFileSync(path.join(clones.workDir(name), voice.audio)),
      avatarId: profile.avatarId,
      engine: order.engine,
      motion: motionPrompt(order),
      key: `${hKey}-${attempt}`,
      title: name,
    });
    // Grava o número antes de esperar: se o PC desligar, a próxima rodada só busca o resultado.
    video = { videoId, attempt };
    clones.writeReceipt(name, receiptFile, video);
    record('video', usd);
  }
  const src = `media/${name}-${hKey.slice(0, 8)}.mp4`;
  const file = path.join(root, 'public', src);
  if (!video.src || !fs.existsSync(file)) {
    deps.onStep('A HeyGen está gerando o vídeo');
    let url = '';
    let offline = 0;
    for (let i = 0; !url; i++) {
      let s: VideoStatus = { state: 'running' };
      try {
        s = await deps.head.status(video.videoId);
        offline = 0;
      } catch (e) {
        // Consultar não gasta: uma queda de internet no meio da espera não derruba um vídeo já pago.
        if (++offline > MAX_OFFLINE) throw e;
      }
      if (s.state === 'failed') {
        clones.writeReceipt(name, receiptFile, { ...video, failed: true });
        throw new Error(`A HeyGen não conseguiu gerar: ${s.reason}. Confira na sua conta se o crédito foi devolvido.`);
      }
      if (s.state === 'done') url = s.url;
      else if (i >= MAX_POLLS) throw new Error('A HeyGen passou de 1 hora gerando. Gere de novo mais tarde: o pedido foi guardado e não será cobrado outra vez.');
      else await deps.wait(POLL_MS);
    }
    deps.onStep('Baixando o vídeo');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await deps.download(url, file);
    video = { ...video, src };
    clones.writeReceipt(name, receiptFile, video);
  }

  // 3) montagem: o ensaio (com os ajustes feitos no editor) passa para os tempos da voz de verdade
  deps.onStep('Encaixando as animações na fala');
  const store = createProjectStore(root);
  const { project: before } = await store.read(name);
  const duration = deps.duration(file);
  const { durationOverride: _drop, ...rest } = before;
  const filmed: Project = { ...rest, source: { src, duration }, words: voice.words, cuts: cutsFromWords(voice.words, duration) };
  const next = retime(filmed, outputWords(before), outputWords(filmed));
  next.overlays = next.overlays.filter((o) => o.id !== REHEARSAL_FACE);
  await store.write(name, next);
  return next;
};
