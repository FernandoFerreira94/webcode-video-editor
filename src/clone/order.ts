/**
 * Pedido do clone: chaves dos recibos, custo que falta e aprovação.
 * Separado do pipeline porque as rotas do Next usam isto e não podem importar a biblioteca visual (React).
 */
import { createHash } from 'node:crypto';
import type { Word } from '../project/schema';
import { ProjectError } from '../project/store';
import { estimate, type Estimate } from './pricing';
import { toSpoken } from './script';
import { createCloneStore, scriptOf, spentUsd, type Order, type Profile } from './store';

const hash = (...parts: string[]) => createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 24);

export type VoiceReceipt = { seconds: number; words: Word[]; audio: string };
export type VideoReceipt = { videoId: string; attempt: number; failed?: boolean; src?: string };

export const motionPrompt = (order: Pick<Order, 'phrases'>) =>
  order.phrases
    .filter((p) => p.motion.trim())
    .map((p) => `When saying "${p.text}": ${p.motion.trim()}.`)
    .join(' ')
    .slice(0, 1200); // limite da HeyGen

export const voiceKey = (o: Order, p: Profile) => hash('voz', toSpoken(scriptOf(o)), p.voiceId, o.voiceModel);
export const videoKey = (o: Order, p: Profile) => hash('video', voiceKey(o, p), p.avatarId, o.engine, motionPrompt(o));

/** Quanto falta pagar, descontando as etapas que já têm recibo. */
export const remainingCost = (root: string, name: string, order: Order): Estimate => {
  const clones = createCloneStore(root);
  const profile = clones.readProfile(order.profileId);
  const voice = clones.readReceipt<VoiceReceipt>(name, `voz-${voiceKey(order, profile)}.json`);
  const video = clones.readReceipt<VideoReceipt>(name, `video-${videoKey(order, profile)}.json`);
  return estimate({ script: scriptOf(order), engine: order.engine, voiceModel: order.voiceModel }, clones.prices(), {
    seconds: voice?.seconds,
    video: Boolean(video && !video.failed),
  });
};

/** Registra a aprovação da pessoa, de tudo ou só da voz. Recalcula no servidor: se o valor subiu desde a tela, pede de novo. */
export const approve = (root: string, name: string, shownUsd: number, { onlyVoice = false } = {}): Order => {
  const clones = createCloneStore(root);
  const order = clones.readOrder(name);
  if (!order) throw new ProjectError('Monte o ensaio antes de gerar', 409);
  const profile = clones.readProfile(order.profileId);
  clones.requireConsent(profile);
  if (!profile.avatarId || !profile.voiceId) throw new ProjectError('Este clone está sem avatar ou sem voz. Cadastre os dois antes de gerar.', 409);
  const cost = remainingCost(root, name, order);
  const now = onlyVoice ? cost.voice : cost.total;
  if (!(shownUsd >= now)) throw new ProjectError(`O custo mudou para US$ ${now.toFixed(2)}. Confira e confirme de novo.`, 409);
  if (spentUsd(order) + now > order.budgetUsd) {
    throw new ProjectError(`Passa do teto deste vídeo (US$ ${order.budgetUsd.toFixed(2)}). Encurte o roteiro ou aumente o teto.`, 409);
  }
  const approved = { ...order, approvedUsd: now };
  clones.writeOrder(name, approved);
  return approved;
};
