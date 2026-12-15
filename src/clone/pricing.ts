/**
 * Custo do clone em dólares. Os valores são uma tabela, não uma consulta: confira quando a HeyGen ou a ElevenLabs mudarem.
 * Para trocar sem mexer no código, crie clones/precos.json com as mesmas chaves.
 * ElevenLabs: elevenlabs.io/pricing/api, lido em 15/12/2026. HeyGen: pesquisa de 14/12/2026, não reconfirmada na página de preços.
 */
import { estimateSeconds } from './script';

export const ENGINES = {
  'heygen-avatar-6-turbo': 'Avatar 6 Turbo',
  'heygen-avatar-6': 'Avatar 6 (qualidade máxima)',
} as const;
export type Engine = keyof typeof ENGINES;

export const VOICE_MODELS = {
  eleven_multilingual_v2: 'Expressiva',
  eleven_flash_v2_5: 'Econômica',
} as const;
export type VoiceModel = keyof typeof VOICE_MODELS;

export type Prices = { videoPerMinute: Record<Engine, number>; voicePer1kChars: Record<VoiceModel, number> };

export const DEFAULT_PRICES: Prices = {
  videoPerMinute: { 'heygen-avatar-6-turbo': 3, 'heygen-avatar-6': 6 },
  voicePer1kChars: { eleven_multilingual_v2: 0.08, eleven_flash_v2_5: 0.04 },
};

/** Arredonda para cima no centavo: a estimativa mostrada nunca é menor que a conta. */
export const cents = (usd: number) => Math.max(0, Math.ceil(usd * 100 - 1e-6)) / 100;

export const voiceCost = (script: string, model: VoiceModel, prices: Prices) => cents((script.length / 1000) * prices.voicePer1kChars[model]);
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
