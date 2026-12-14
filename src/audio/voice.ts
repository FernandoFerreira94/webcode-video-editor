/**
 * Processa a voz do vídeo bruto com ffmpeg (local e grátis): tom (semitons) + efeito.
 * Gera um arquivo do mesmo tamanho do bruto, para continuar alinhado com os cortes.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Project } from '../project/schema';

const PRESETS: Record<Project['voice']['preset'], { filter: string; pitch?: number }> = {
  original: { filter: '' },
  grave: { filter: 'bass=g=3', pitch: -3 },
  agudo: { filter: 'treble=g=2', pitch: 3 },
  radio: { filter: 'highpass=f=300,lowpass=f=3400,acompressor=threshold=-20dB:ratio=4' },
  locutor: { filter: 'acompressor=threshold=-18dB:ratio=3:attack=5:release=80,bass=g=3,treble=g=2' },
  robo: { filter: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75" },
  eco: { filter: 'aecho=0.8:0.6:70|140:0.3|0.15' },
};

let hasRubberband: boolean | null = null;
const rubberbandAvailable = () => {
  if (hasRubberband === null) {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8' });
    hasRubberband = / rubberband /.test(r.stdout ?? '');
  }
  return hasRubberband;
};

/** Filtro de tom: rubberband (melhor) ou asetrate + atempo (funciona em qualquer ffmpeg). */
const pitchFilter = (semitones: number, sampleRate = 48000) => {
  if (!semitones) return '';
  const f = Math.pow(2, semitones / 12);
  if (rubberbandAvailable()) return `rubberband=pitch=${f.toFixed(5)}`;
  return `asetrate=${Math.round(sampleRate * f)},aresample=${sampleRate},atempo=${(1 / f).toFixed(5)}`;
};

export { voiceSignature } from './signature';

/** Monta a cadeia de filtros para o preset + ajuste fino de tom. */
export const voiceFilterChain = (v: Project['voice']) => {
  const preset = PRESETS[v.preset];
  const semis = (preset.pitch ?? 0) + v.pitch;
  return [pitchFilter(semis), preset.filter].filter(Boolean).join(',');
};

/**
 * Gera public/media/<nome>.voice.wav. Devolve o caminho relativo a public/,
 * ou null quando não há nada a processar (voz original sem ajuste de tom).
 */
export const processVoiceLocal = (root: string, name: string, project: Project): string | null => {
  if (!project.source) throw new Error('Projeto sem vídeo bruto: não há voz para processar');
  const chain = voiceFilterChain(project.voice);
  if (!chain) return null;
  const input = path.join(root, 'public', project.source.src);
  if (!fs.existsSync(input)) throw new Error(`Arquivo do bruto não encontrado: public/${project.source.src}`);
  const rel = `media/${name}.voice.wav`;
  const out = path.join(root, 'public', rel);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vn', '-ac', '1', '-ar', '48000', '-af', chain, out], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(`ffmpeg falhou: ${r.stderr || r.error}`);
  return rel;
};
