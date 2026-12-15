/**
 * Gera o vídeo do clone já aprovado na tela. Iniciado por scripts/job.mjs:
 *   node --import tsx scripts/clone.ts <projeto>
 * GASTA CRÉDITOS, até o valor aprovado em projects/<projeto>/clone/pedido.json.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { runClone } from '../src/clone/pipeline';
import { elevenLabsVoice, heygenVideo } from '../src/clone/providers';

const duration = (file: string) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8', windowsHide: true });
  const s = Number(r.stdout?.trim());
  if (!s) throw new Error('Não consegui ler a duração do arquivo gerado (ffprobe instalado?)');
  return s;
};

const download = async (url: string, file: string) => {
  if (new URL(url).protocol !== 'https:') throw new Error('Endereço do vídeo inesperado');
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Não consegui baixar o vídeo (${res.status}). Gere de novo: não será cobrado outra vez.`);
  const tmp = `${file}.parte`;
  await pipeline(Readable.fromWeb(res.body as never), fs.createWriteStream(tmp));
  fs.renameSync(tmp, file);
};

try {
  await runClone(process.cwd(), process.argv[2], {
    voice: elevenLabsVoice(),
    head: heygenVideo(),
    duration,
    download,
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    onStep: (s) => console.log(`etapa: ${s}`),
  });
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
