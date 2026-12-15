#!/usr/bin/env node
/**
 * Roda uma tarefa demorada e grava o andamento em projects/<nome>/.job.json.
 * Iniciado por src/project/jobs.ts:  node scripts/job.mjs <nome> prepare|export|claude|clone|cutout [entrada]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [name, kind, input = ''] = process.argv.slice(2);
const dir = path.join('projects', name);
const file = path.join(dir, '.job.json');
const uploads = path.resolve('uploads');
const now = Date.now();
const job = { kind, state: 'running', step: 'Começando', progress: null, pid: process.pid, startedAt: now, updatedAt: now };

const save = (patch) => {
  Object.assign(job, patch, { updatedAt: Date.now() });
  try {
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(job));
    fs.renameSync(`${file}.tmp`, file);
  } catch {
    // No Windows o rename falha se alguém estiver lendo; a próxima atualização grava.
    if (job.state !== 'running') fs.writeFileSync(file, JSON.stringify(job));
  }
};

const cutoutSrc = `media/${name}.cutout.webm`;
/** Lê o projeto só no fim: a pessoa pode ter editado durante o recorte. */
const saveCutout = () => {
  const project = path.join(dir, 'project.json');
  const data = JSON.parse(fs.readFileSync(project, 'utf8'));
  data.source.cutoutSrc = cutoutSrc;
  fs.writeFileSync(`${project}.tmp`, JSON.stringify(data, null, 2));
  fs.renameSync(`${project}.tmp`, project);
};

const COMMANDS = {
  prepare: () => [process.execPath, ['scripts/prepare.mjs', input, '--name', name], 'Lendo o vídeo'],
  export: () => [process.execPath, ['scripts/render.mjs', path.join(dir, 'project.json')], 'Montando o vídeo'],
  // O pedido vai pela entrada padrão: nenhum argumento tem espaço (seguro também no Windows).
  // O Claude só recebe as ferramentas do MCP do editor, nada de shell ou arquivos.
  claude: () => ['claude', ['-p', '--mcp-config', '.mcp.json', '--strict-mcp-config', '--allowedTools', 'mcp__video-editor', '--output-format', 'text'], 'O Claude está editando'],
  cutout: () => [process.env.PYTHON ?? 'python', ['scripts/cutout.py', input, path.join('public', cutoutSrc)], 'Tirando o fundo'],
  clone: () => [process.execPath, ['--import', 'tsx', 'scripts/clone.ts', name], 'Conferindo o pedido'],
};
const [cmd, args, step] = COMMANDS[kind]();
save({ step });

const log = fs.createWriteStream(path.join(dir, '.job.log'));
const child = spawn(cmd, args, {
  stdio: ['pipe', 'pipe', 'pipe'],
  shell: cmd === 'claude' && process.platform === 'win32',
  windowsHide: true,
  env: { ...process.env, PYTHONUNBUFFERED: '1' },
});
child.stdin.on('error', () => {});
child.stdin.end(kind === 'claude' ? input : '');

let tail = [];
const onLine = (line) => {
  if (!line.trim()) return;
  tail = [...tail, line.trim()].slice(-6);
  if (Date.now() - job.updatedAt < 400 && !line.startsWith('etapa:')) return;
  const stage = line.match(/^etapa: (.+)/);
  const pct = line.match(/^progresso: (\d+)/);
  const frames = kind === 'export' && line.match(/(Rendered|Encoded|Stitched)\D+(\d+)\/(\d+)/i);
  if (stage) save({ step: stage[1], progress: null });
  else if (pct) save({ progress: Math.min(99, Number(pct[1])) });
  else if (frames) save({ step: /rendered/i.test(frames[1]) ? 'Desenhando os quadros' : 'Gravando o MP4', progress: Math.min(99, Math.round((100 * frames[2]) / frames[3])) });
};
for (const stream of [child.stdout, child.stderr]) {
  let rest = '';
  stream.setEncoding('utf8');
  stream.on('data', (d) => {
    log.write(d);
    const lines = (rest + d).split(/[\r\n]+/);
    rest = lines.pop();
    lines.forEach(onLine);
  });
  stream.on('end', () => onLine(rest));
}

const finish = (error) => {
  if (kind === 'cutout' && !error) {
    try {
      saveCutout();
    } catch (e) {
      error = `O recorte ficou pronto, mas não consegui gravar no projeto: ${e.message}`;
    }
  }
  // O bruto enviado pelo navegador já foi copiado para public/media; arquivo do próprio PC nunca é apagado.
  if (kind === 'prepare' && !error && path.resolve(input).startsWith(uploads + path.sep)) fs.rmSync(input, { force: true });
  save(error ? { state: 'error', error } : { state: 'done', step: 'Pronto', progress: 100, ...(kind === 'claude' ? { step: tail.join(' ').slice(0, 600) } : {}) });
};
child.on('error', (e) => finish(e.message));
child.on('close', (code) => finish(code === 0 ? null : tail.slice(-3).join(' ').slice(0, 500) || `Saiu com código ${code}`));
