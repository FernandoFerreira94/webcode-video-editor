import fs from 'node:fs/promises';
import path from 'node:path';
import { projectSchema, type Project } from '../../src/project/schema';

const ROOT = path.join(process.cwd(), 'projects');
const NAME_RE = /^[\w-]{1,80}$/;

export class ProjectError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const fileFor = (name: string) => {
  if (!NAME_RE.test(name)) throw new ProjectError('Nome de projeto inválido', 400);
  return path.join(ROOT, name, 'project.json');
};

export type ProjectSummary = { name: string; title: string; duration: number | null; updatedAt: number };

export const listProjects = async (): Promise<ProjectSummary[]> => {
  const dirs = await fs.readdir(ROOT, { withFileTypes: true }).catch(() => []);
  const out: ProjectSummary[] = [];
  for (const d of dirs) {
    if (!d.isDirectory() || !NAME_RE.test(d.name)) continue;
    try {
      const { project, mtime } = await readProject(d.name);
      out.push({ name: d.name, title: project.meta.title, duration: project.source?.duration ?? null, updatedAt: mtime });
    } catch {
      // projeto inválido: ignora na lista
    }
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
};

export const readProject = async (name: string): Promise<{ project: Project; mtime: number }> => {
  const file = fileFor(name);
  const [raw, stat] = await Promise.all([
    fs.readFile(file, 'utf8').catch(() => {
      throw new ProjectError('Projeto não encontrado', 404);
    }),
    fs.stat(file),
  ]);
  const parsed = projectSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) throw new ProjectError(`project.json inválido: ${parsed.error.issues[0]?.message}`, 422);
  return { project: parsed.data, mtime: stat.mtimeMs };
};

export const projectMtime = async (name: string) => (await fs.stat(fileFor(name))).mtimeMs;

/** Grava de forma atômica (arquivo temporário + rename) para nunca deixar JSON pela metade. */
export const writeProject = async (name: string, data: unknown): Promise<number> => {
  const parsed = projectSchema.safeParse(data);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    throw new ProjectError(`Projeto inválido em ${i?.path.join('.')}: ${i?.message}`, 422);
  }
  const file = fileFor(name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(parsed.data, null, 2));
  await fs.rename(tmp, file);
  return (await fs.stat(file)).mtimeMs;
};
