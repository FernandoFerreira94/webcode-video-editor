/**
 * Serviços pagos do clone. Cada um fica atrás de uma interface para a fase 2 trocar por modelo próprio
 * (Chatterbox, MuseTalk) sem mexer no fluxo. Nada aqui decide gastar: quem chama já passou pela aprovação.
 */
import type { Word } from '../project/schema';
import type { Engine, VoiceModel } from './pricing';

export type VoiceProvider = {
  speak: (o: { text: string; voiceId: string; model: VoiceModel }) => Promise<{ audio: Buffer; words: Word[] }>;
};

export type VideoStatus = { state: 'running' } | { state: 'done'; url: string } | { state: 'failed'; reason: string };

export type TalkingHeadProvider = {
  /** Envia o áudio e pede o vídeo. `key` igual não cobra duas vezes. */
  start: (o: { audio: Buffer; avatarId: string; engine: Engine; motion: string; key: string; title: string }) => Promise<string>;
  status: (videoId: string) => Promise<VideoStatus>;
};

type Fetch = typeof fetch;

const need = (name: 'ELEVENLABS_API_KEY' | 'HEYGEN_API_KEY') => {
  const k = process.env[name];
  if (!k) throw new Error(`Falta ${name} no arquivo .env.local do editor`);
  return k;
};

const check = async (res: Response, who: string) => {
  if (!res.ok) throw new Error(`${who} respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
};

/** Junta as letras com tempo da ElevenLabs em palavras. É o próprio roteiro, então não há erro de transcrição. */
export const wordsFromAlignment = (a: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }): Word[] => {
  const words: Word[] = [];
  let cur: Word | null = null;
  a.characters.forEach((c, i) => {
    if (/^\s*$/.test(c)) {
      cur = null;
      return;
    }
    if (!cur) words.push((cur = { text: '', start: a.character_start_times_seconds[i], end: 0 }));
    cur.text += c;
    cur.end = a.character_end_times_seconds[i];
  });
  return words;
};

export const elevenLabsVoice = (fetchFn: Fetch = fetch): VoiceProvider => ({
  speak: async ({ text, voiceId, model }) => {
    const res = await fetchFn(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': need('ELEVENLABS_API_KEY'), 'content-type': 'application/json' },
      // language_code não é aceito pelo modelo multilingual v2.
      body: JSON.stringify({ text, model_id: model, ...(model === 'eleven_flash_v2_5' ? { language_code: 'pt' } : {}) }),
    });
    const body = (await check(res, 'ElevenLabs')) as { audio_base64: string; alignment: Parameters<typeof wordsFromAlignment>[0] | null };
    if (!body.audio_base64 || !body.alignment) throw new Error('A ElevenLabs respondeu sem o áudio ou sem os tempos da fala');
    return { audio: Buffer.from(body.audio_base64, 'base64'), words: wordsFromAlignment(body.alignment) };
  },
});

const HEYGEN = 'https://api.heygen.com/v3';

export const heygenVideo = (fetchFn: Fetch = fetch): TalkingHeadProvider => ({
  start: async ({ audio, avatarId, engine, motion, key, title }) => {
    const auth = { 'x-api-key': need('HEYGEN_API_KEY') };
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/mpeg' }), 'voz.mp3');
    const asset = (await check(await fetchFn(`${HEYGEN}/assets`, { method: 'POST', headers: { ...auth, 'idempotency-key': `${key}-audio` }, body: form }), 'HeyGen (áudio)')) as {
      data: { asset_id: string };
    };
    const made = (await check(
      await fetchFn(`${HEYGEN}/videos`, {
        method: 'POST',
        headers: { ...auth, 'content-type': 'application/json', 'idempotency-key': key },
        body: JSON.stringify({
          type: 'avatar',
          avatar_id: avatarId,
          audio_asset_id: asset.data.asset_id,
          engine: { type: engine }, // sem isto a HeyGen usa o motor antigo
          aspect_ratio: '9:16',
          resolution: '1080p',
          title,
          ...(motion ? { motion_prompt: motion } : {}),
        }),
      }),
      'HeyGen (vídeo)',
    )) as { data: { video_id: string } };
    if (!made.data?.video_id) throw new Error('A HeyGen não devolveu o número do vídeo');
    return made.data.video_id;
  },
  status: async (videoId) => {
    const res = await fetchFn(`${HEYGEN}/videos/${encodeURIComponent(videoId)}`, { headers: { 'x-api-key': need('HEYGEN_API_KEY') } });
    const { data } = (await check(res, 'HeyGen')) as { data: { status: string; video_url?: string; failure_code?: string; failure_message?: string } };
    if (data.status === 'completed' && data.video_url) return { state: 'done', url: data.video_url };
    if (data.status === 'failed' || data.status === 'cancelled') {
      return { state: 'failed', reason: [data.failure_message, data.failure_code].filter(Boolean).join(' · ') || data.status };
    }
    return { state: 'running' };
  },
});

export type Look = { id: string; name: string; image: string };

/** Avatares próprios da conta HeyGen que aceitam o Avatar 6. Só leitura, não gasta crédito. */
export const listLooks = async (fetchFn: Fetch = fetch): Promise<Look[]> => {
  const res = await fetchFn(`${HEYGEN}/avatars/looks?ownership=private&limit=50`, { headers: { 'x-api-key': need('HEYGEN_API_KEY') } });
  const { data } = (await check(res, 'HeyGen')) as { data: { id: string; name: string; supported_api_engines?: string[]; preview_image_url?: string }[] };
  return data
    .filter((l) => !l.supported_api_engines || l.supported_api_engines.some((e) => e.startsWith('heygen-avatar-6')))
    .map((l) => ({ id: l.id, name: l.name, image: l.preview_image_url ?? '' }));
};
