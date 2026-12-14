/**
 * Troca de voz por IA com a ElevenLabs (speech-to-speech): mantém o ritmo e a entonação da sua fala
 * e troca o timbre pela voz escolhida. GASTA CRÉDITOS da sua conta ElevenLabs: só roda quando você manda.
 * Precisa de ELEVENLABS_API_KEY no .env.local.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Project } from '../project/schema';

const API = 'https://api.elevenlabs.io/v1';

const key = () => {
  const k = process.env.ELEVENLABS_API_KEY;
  if (!k) throw new Error('Defina ELEVENLABS_API_KEY no .env.local para usar a troca de voz por IA');
  return k;
};

export const listVoices = async (): Promise<{ id: string; name: string; category?: string }[]> => {
  const res = await fetch(`${API}/voices`, { headers: { 'xi-api-key': key() } });
  if (!res.ok) throw new Error(`ElevenLabs respondeu ${res.status}`);
  const body = (await res.json()) as { voices: { voice_id: string; name: string; category?: string }[] };
  return body.voices.map((v) => ({ id: v.voice_id, name: v.name, category: v.category }));
};

/** Gera public/media/<nome>.voice-ai.mp3 com a voz trocada e devolve o caminho relativo a public/. */
export const changeVoiceAI = async (root: string, name: string, project: Project): Promise<string> => {
  if (!project.source) throw new Error('Projeto sem vídeo bruto');
  const voiceId = project.voice.aiVoiceId;
  if (!voiceId) throw new Error('Escolha a voz (aiVoiceId) antes de trocar por IA');

  // extrai só o áudio, em mp3 leve, para enviar
  const input = path.join(root, 'public', project.source.src);
  const tmp = path.join(root, 'public', 'media', `${name}.voice-src.mp3`);
  const ex = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vn', '-ac', '1', '-ar', '44100', '-b:a', '128k', tmp], { encoding: 'utf8' });
  if (ex.status !== 0) throw new Error(`ffmpeg falhou ao extrair o áudio: ${ex.stderr}`);

  try {
    const form = new FormData();
    form.append('audio', new Blob([fs.readFileSync(tmp)], { type: 'audio/mpeg' }), 'voz.mp3');
    form.append('model_id', 'eleven_multilingual_sts_v2');
    form.append('remove_background_noise', 'false');
    const res = await fetch(`${API}/speech-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key() },
      body: form,
    });
    if (!res.ok) throw new Error(`ElevenLabs respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const rel = `media/${name}.voice-ai.mp3`;
    fs.writeFileSync(path.join(root, 'public', rel), Buffer.from(await res.arrayBuffer()));
    return rel;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};
