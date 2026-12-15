/**
 * Tarefas demoradas (preparar um bruto, exportar o MP4, pedir edição ao Claude), uma por projeto.
 * O andamento fica em projects/<nome>/.job.json: o editor e o MCP leem o mesmo arquivo, e a tarefa
 * continua mesmo se quem a iniciou fechar. Quem grava é scripts/job.mjs.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { safeFileName } from './media';
import { ProjectError } from './store';

export type JobKind = 'prepare' | 'export' | 'claude' | 'clone' | 'cutout';
export type Job = {
  kind: JobKind;
  state: 'running' | 'done' | 'error';
  step: string;
  progress: number | null;
  error?: string;
  pid: number;
  startedAt: number;
  updatedAt: number;
};

const NAME_RE = /^[\w-]{1,80}$/;
export const VIDEO_EXT = ['.mp4', '.mov', '.webm', '.mkv', '.m4v'];

const dirOf = (root: string, name: string) => {
  if (!NAME_RE.test(name)) throw new ProjectError('Nome de projeto inválido', 400);
  return path.join(root, 'projects', name);
};

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

export const readJob = (root: string, name: string): Job | null => {
  const file = path.join(dirOf(root, name), '.job.json');
  let job: Job;
  try {
    job = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
  // PC desligado ou processo encerrado no meio: sem isto a tela ficaria "em andamento" para sempre.
  if (job.state === 'running' && !alive(job.pid)) return { ...job, state: 'error', error: 'A tarefa foi interrompida. Tente de novo.' };
  return job;
};

export const listJobs = (root: string): Record<string, Job> => {
  const out: Record<string, Job> = {};
  const dir = path.join(root, 'projects');
  for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const job = NAME_RE.test(name) ? readJob(root, name) : null;
    if (job) out[name] = job;
  }
  return out;
};

const start = (root: string, name: string, kind: JobKind, input = ''): Job => {
  if (readJob(root, name)?.state === 'running') throw new ProjectError('Este projeto já tem uma tarefa em andamento', 409);
  const dir = dirOf(root, name);
  fs.mkdirSync(dir, { recursive: true });
  const child = spawn(process.execPath, [path.join(root, 'scripts', 'job.mjs'), name, kind, input], {
    cwd: root,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.on('error', () => {});
  child.unref();
  if (!child.pid) throw new ProjectError('Não consegui iniciar a tarefa', 500);
  const now = Date.now();
  const job: Job = { kind, state: 'running', step: 'Começando', progress: null, pid: child.pid, startedAt: now, updatedAt: now };
  fs.writeFileSync(path.join(dir, '.job.json'), JSON.stringify(job));
  return job;
};

/** Nome de projeto livre a partir do nome do arquivo: nunca reaproveita um projeto que já existe. */
export const freeName = (root: string, wanted: string) => {
  const base = safeFileName(wanted).replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video';
  let name = base;
  for (let i = 2; fs.existsSync(path.join(root, 'projects', name)); i++) name = `${base}-${i}`;
  return name;
};

/** Cria o projeto a partir de um vídeo bruto: converte se preciso, corta as pausas e transcreve. */
export const startPrepare = (root: string, file: string, wanted?: string) => {
  const ext = path.extname(file).toLowerCase();
  if (!VIDEO_EXT.includes(ext)) throw new ProjectError(`Envie um vídeo (${VIDEO_EXT.join(', ')})`, 400);
  if (!fs.existsSync(file)) throw new ProjectError('Arquivo de vídeo não encontrado', 404);
  const name = freeName(root, wanted?.trim() || path.basename(file, path.extname(file)));
  return { name, job: start(root, name, 'prepare', path.resolve(file)) };
};

export const exportPath = (root: string, name: string) => {
  dirOf(root, name);
  return path.join(root, 'out', `${name}.mp4`);
};

const requireProject = (root: string, name: string) => {
  if (!fs.existsSync(path.join(dirOf(root, name), 'project.json'))) throw new ProjectError(`Projeto "${name}" não encontrado`, 404);
};

export const startExport = (root: string, name: string) => {
  requireProject(root, name);
  return start(root, name, 'export');
};

/** Tira o fundo do vídeo do projeto, neste PC e de graça. O job.mjs grava o recorte no projeto. */
export const startCutout = (root: string, name: string) => {
  requireProject(root, name);
  const src = JSON.parse(fs.readFileSync(path.join(dirOf(root, name), 'project.json'), 'utf8')).source?.src;
  const publicDir = path.join(root, 'public');
  const video = path.resolve(publicDir, String(src ?? ''));
  if (!src || !video.startsWith(publicDir + path.sep) || !fs.existsSync(video)) throw new ProjectError('Este projeto não tem um vídeo neste PC para recortar', 400);
  return start(root, name, 'cutout', path.relative(root, video));
};

/** GASTA CRÉDITOS: só chame depois de `approve` (src/clone/order.ts). */
export const startClone = (root: string, name: string) => {
  requireProject(root, name);
  return start(root, name, 'clone');
};

export const startClaude = (root: string, name: string, prompt: string) => {
  requireProject(root, name);
  return start(root, name, 'claude', prompt);
};
