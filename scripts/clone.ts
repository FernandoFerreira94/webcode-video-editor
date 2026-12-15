/**
 * Gera o vídeo do clone já aprovado na tela. Iniciado por scripts/job.mjs:
 *   node --import tsx scripts/clone.ts <projeto>
 * Pelo terminal, o valor aprovado vai junto: scripts/clone.ts <projeto> --aprovado 0.02 --so-voz
 * GASTA CRÉDITOS, até o valor aprovado em projects/<projeto>/clone/pedido.json.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseArgs } from 'node:util';
import { approve } from '../src/clone/order';
import { runClone } from '../src/clone/pipeline';
import { heygenVideo, heygenVoice } from '../src/clone/providers';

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
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { aprovado: { type: 'string' }, 'so-voz': { type: 'boolean' } } });
  const [name] = positionals;
  const only = { onlyVoice: values['so-voz'] };
  if (values.aprovado) approve(process.cwd(), name, Number(values.aprovado), only);
  await runClone(process.cwd(), name, {
    voice: heygenVoice(),
    head: heygenVideo(),
    duration,
    download,
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    onStep: (s) => console.log(`etapa: ${s}`),
  }, only);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
