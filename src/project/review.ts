/** Aprovação do vídeo: o que falta para aprovar e se a versão aprovada ainda é a atual. Roda no navegador e no MCP. */
import type { Project } from './schema';

/** JSON com as chaves em ordem: a mesma versão dá o mesmo texto, venha do editor ou do disco. */
const stable = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map((x) => stable(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object') {
    const entries = Object.entries(v).filter(([, x]) => x !== undefined);
    return `{${entries.sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`).join(',')}}`;
  }
  return JSON.stringify(v);
};

/** Identifica o conteúdo do vídeo. Notas e a própria aprovação ficam de fora: não mudam a imagem nem o som. */
export const versionOf = (project: Project): string => {
  const { notes: _notes, review: _review, ...content } = project;
  let hash = 0x811c9dc5;
  for (const ch of stable(content)) hash = Math.imul(hash ^ ch.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
};

export type ReviewState = 'pendente' | 'conferir' | 'pronto' | 'aprovado' | 'mudou';

/**
 * pendente = há nota escrita ou enviada sem resposta; conferir = o Claude respondeu e falta o Fernando ver;
 * pronto = nada em aberto; aprovado = a versão atual foi aprovada; mudou = o vídeo mudou depois da aprovação.
 */
export const reviewState = (project: Project): ReviewState => {
  const has = (...status: string[]) => project.notes.some((n) => status.includes(n.status));
  if (has('draft', 'sent')) return 'pendente';
  if (has('applied', 'rejected')) return 'conferir';
  if (!project.review) return 'pronto';
  return project.review.of === versionOf(project) ? 'aprovado' : 'mudou';
};

/** Aprova a versão atual e dá por aceitas as respostas que faltava conferir. Com nota em aberto, não aprova. */
export const approve = (project: Project, now: string): Project => {
  if (reviewState(project) === 'pendente') throw new Error('Há notas sem resposta: envie ou apague antes de aprovar.');
  const notes = project.notes.map((n) => ({ ...n, status: 'approved' as const }));
  return { ...project, notes, review: { approvedAt: now, of: versionOf(project) } };
};
