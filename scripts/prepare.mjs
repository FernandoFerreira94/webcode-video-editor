#!/usr/bin/env node
/**
 * Prepara um vídeo bruto: copia para public/media, corta silêncios e transcreve.
 *
 * Uso:
 *   npm run prepare-video -- caminho/do/bruto.mp4 --name meu-reel
 * Opções:
 *   --noise -32        limiar de silêncio em dB (mais negativo = mais sensível)
 *   --min-silence 0.45 pausa mínima (s) para virar corte
 *   --pad 0.12         folga (s) mantida antes e depois de cada fala
 *   --model small      modelo do faster-whisper (tiny, base, small, medium, large-v3)
 *   --no-transcribe    pula a transcrição
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const input = args[0] && !args[0].startsWith('--') ? args[0] : undefined;
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};

if (!input || !fs.existsSync(input)) {
  console.error('Informe o vídeo: npm run prepare-video -- bruto.mp4 --name meu-reel');
  process.exit(1);
}

const name = opt('name', path.basename(input, path.extname(input))).replace(/[^\w-]+/g, '-');
const noise = Number(opt('noise', -32));
const minSilence = Number(opt('min-silence', 0.45));
const pad = Number(opt('pad', 0.12));
const model = opt('model', 'small');
const skipTranscribe = args.includes('--no-transcribe');

const run = (cmd, cmdArgs) => {
  const r = spawnSync(cmd, cmdArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  return r;
};

// 1) duração
const probe = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]);
const duration = Number(probe.stdout.trim());
if (!duration) throw new Error('Não consegui ler a duração do vídeo (ffprobe instalado?)');

// 2) leva para public/media (o Remotion só lê arquivos de public/)
// Celular costuma gravar em HEVC/.mov, que o Chrome não toca no preview: nesse caso converte para H.264.
const codec = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,pix_fmt', '-of', 'csv=p=0', input]).stdout.trim();
if (!codec) throw new Error('O arquivo não tem imagem de vídeo');
const ready = path.extname(input).toLowerCase() === '.mp4' && /^h264,yuvj?420p\b/.test(codec);
const mediaRel = `media/${name}.mp4`;
const mediaPath = path.join('public', mediaRel);
fs.mkdirSync('public/media', { recursive: true });
if (ready) fs.copyFileSync(input, mediaPath);
else {
  console.log('etapa: Convertendo o vídeo');
  const r = run('ffmpeg', ['-y', '-v', 'error', '-i', input, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', mediaPath]);
  if (r.status !== 0) throw new Error(`Não consegui converter o vídeo: ${r.stderr.trim().slice(-300)}`);
}

// 3) detecta silêncios
console.log('etapa: Cortando as pausas');
const sd = run('ffmpeg', ['-hide_banner', '-i', input, '-af', `silencedetect=noise=${noise}dB:d=${minSilence}`, '-f', 'null', '-']);
const log = sd.stderr;
const silences = [];
let open = null;
for (const line of log.split('\n')) {
  const s = line.match(/silence_start: ([\d.]+)/);
  const e = line.match(/silence_end: ([\d.]+)/);
  if (s) open = Number(s[1]);
  if (e && open !== null) {
    silences.push([open, Number(e[1])]);
    open = null;
  }
}
if (open !== null) silences.push([open, duration]);

const cuts = [];
let cursor = 0;
for (const [s, e] of silences) {
  if (s > cursor) cuts.push({ start: Math.max(0, cursor - pad), end: Math.min(duration, s + pad) });
  cursor = e;
}
if (cursor < duration) cuts.push({ start: Math.max(0, cursor - pad), end: duration });
const round = (n) => Math.round(n * 1000) / 1000;
const keptCuts = cuts.filter((c) => c.end - c.start >= 0.25).map((c) => ({ start: round(c.start), end: round(c.end) }));
const kept = keptCuts.reduce((a, c) => a + (c.end - c.start), 0);

// 4) transcrição local com faster-whisper
let words = [];
const outDir = path.join('projects', name);
fs.mkdirSync(outDir, { recursive: true });
const wordsPath = path.join(outDir, 'words.json');
if (!skipTranscribe) {
  console.log('etapa: Transcrevendo a fala');
  const pythons = [process.env.PYTHON, 'python', 'py', 'python3'].filter(Boolean);
  let ok = false;
  let crashed = false; // o script sai com 2 quando falta o faster-whisper e com 1 quando quebra
  for (const py of pythons) {
    const r = spawnSync(py, ['scripts/transcribe.py', input, wordsPath, '--model', model], { stdio: 'inherit' });
    if (!r.error && r.status === 0) {
      ok = true;
      break;
    }
    if (r.status === 1) crashed = true;
  }
  if (ok) words = JSON.parse(fs.readFileSync(wordsPath, 'utf8'));
  else if (crashed) console.warn('⚠ A transcrição falhou: veja o erro do Python acima.');
  else console.warn('⚠ Transcrição pulada: instale com "pip install faster-whisper" e rode de novo.');
}

// 5) projeto
const projectPath = path.join(outDir, 'project.json');
const previous = fs.existsSync(projectPath) ? JSON.parse(fs.readFileSync(projectPath, 'utf8')) : {};
const project = {
  version: 1,
  meta: { title: name, fps: 30, width: 1080, height: 1920 },
  style: { preset: 'webcode' },
  captions: { enabled: true, position: 'bottom', maxWords: 3 },
  overlays: [],
  transitions: [],
  camera: [],
  sfx: [],
  music: null,
  notes: [],
  ...previous, // preserva motion e notas se você rodar de novo
  source: { src: mediaRel, duration: round(duration) },
  cuts: keptCuts,
  words,
};
fs.writeFileSync(projectPath, JSON.stringify(project, null, 2));

console.log(`\n✓ ${projectPath}`);
console.log(`  bruto: ${duration.toFixed(1)}s → final: ${kept.toFixed(1)}s (${keptCuts.length} trechos, ${silences.length} pausas removidas)`);
console.log(`  palavras transcritas: ${words.length}`);
console.log('\nPróximo passo: peça ao Claude para gerar o motion (ver CLAUDE.md) e rode');
console.log(`  npm run render -- ${projectPath}`);
