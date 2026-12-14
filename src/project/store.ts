/**
 * Leitura e gravação de projetos no disco. Usado pelo editor (API do Next) e pelo servidor MCP,
 * para que os dois sigam exatamente as mesmas regras de validação e gravação.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { projectSchema, type Project } from './schema';

const NAME_RE = /^[\w-]{1,80}$/;

export class ProjectError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export const createProjectStore = (root: string) => {
  const projectsDir = path.join(root, 'projects');

  const fileFor = (name: string) => {
    if (!NAME_RE.test(name)) throw new ProjectError('Nome de projeto inválido', 400);
    return path.join(projectsDir, name, 'project.json');
  };

  const read = async (name: string): Promise<{ project: Project; mtime: number }> => {
    const file = fileFor(name);
    let raw: string;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch {
      throw new ProjectError(`Projeto "${name}" não encontrado`, 404);
    }
    const stat = await fs.stat(file);
    const parsed = projectSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      throw new ProjectError(`project.json inválido em ${i?.path.join('.')}: ${i?.message}`, 422);
    }
    return { project: parsed.data, mtime: stat.mtimeMs };
  };

  const mtime = async (name: string) => (await fs.stat(fileFor(name))).mtimeMs;

  /** Valida e grava de forma atômica (temporário + rename). Devolve o novo mtime. */
  const write = async (name: string, data: unknown): Promise<number> => {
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

  const list = async () => {
    const dirs = await fs.readdir(projectsDir, { withFileTypes: true }).catch(() => []);
    const out: { name: string; title: string; duration: number | null; updatedAt: number; pendingNotes: number }[] = [];
    for (const d of dirs) {
      if (!d.isDirectory() || !NAME_RE.test(d.name)) continue;
      try {
        const { project, mtime: m } = await read(d.name);
        out.push({
          name: d.name,
          title: project.meta.title,
          duration: project.source?.duration ?? null,
          updatedAt: m,
          pendingNotes: project.notes.filter((n) => n.status === 'sent').length,
        });
      } catch {
        // projeto inválido: fica fora da lista
      }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  };

  return { read, write, mtime, list, projectsDir };
};
