/**
 * Custo do clone em dólares. Os valores são uma tabela, não uma consulta: confira quando a HeyGen mudar.
 * Para trocar sem mexer no código, crie clones/precos.json com as mesmas chaves.
 * Voz: POST /v3/pricing/estimate da HeyGen (não cobra), lido em 15/12/2026.
 * Vídeo: ajuda da HeyGen, lida em 15/12/2026 (o estimador da API ainda não cobre /v3/videos).
 */
import { estimateSeconds, toSpoken } from './script';

export const ENGINES = {
  'heygen-avatar-6-turbo': 'Avatar 6 Turbo',
  'heygen-avatar-6': 'Avatar 6 (qualidade máxima)',
} as const;
export type Engine = keyof typeof ENGINES;

export const VOICE_MODELS = {
  'heygen-voice-1': 'Expressiva',
  'heygen-voice-1-turbo': 'Econômica',
} as const;
export type VoiceModel = keyof typeof VOICE_MODELS;

export type Prices = { videoPerMinute: Record<Engine, number>; voicePer1kChars: Record<VoiceModel, number> };

export const DEFAULT_PRICES: Prices = {
  videoPerMinute: { 'heygen-avatar-6-turbo': 3, 'heygen-avatar-6': 6 },
  voicePer1kChars: { 'heygen-voice-1': 0.015, 'heygen-voice-1-turbo': 0.004 },
};

/** Arredonda para cima no centavo: a estimativa mostrada nunca é menor que a conta. */
export const cents = (usd: number) => Math.max(0, Math.ceil(usd * 100 - 1e-6)) / 100;

export const voiceCost = (script: string, model: VoiceModel, prices: Prices) => cents((toSpoken(script).length / 1000) * prices.voicePer1kChars[model]);
export const videoCost = (seconds: number, engine: Engine, prices: Prices) => cents((Math.ceil(seconds) / 60) * prices.videoPerMinute[engine]);

export type Estimate = { seconds: number; voice: number; video: number; total: number };

/** Etapa já gerada custa zero. `seconds` é a duração real da voz, quando ela já existe. */
export const estimate = (
  o: { script: string; engine: Engine; voiceModel: VoiceModel },
  prices: Prices = DEFAULT_PRICES,
  done: { seconds?: number; video?: boolean } = {},
): Estimate => {
  // Sem a voz pronta, a duração é um palpite: 15% de folga evita prometer menos do que vai custar.
  const seconds = done.seconds ?? estimateSeconds(o.script) * 1.15;
  const voice = done.seconds === undefined ? voiceCost(o.script, o.voiceModel, prices) : 0;
  const video = done.video ? 0 : videoCost(seconds, o.engine, prices);
  return { seconds, voice, video, total: cents(voice + video) };
};
