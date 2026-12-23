/** Regras da primeira tela: etapa de cada vídeo, trecho da fala e busca. Sem acesso a disco, para rodar também no navegador. */
import type { Project } from './schema';
import { mapCuts, outputDuration, outputWords } from './time';

/** Modelo é o projeto de partida: fica em lista própria e é usado por cópia. */
export const isModel = (name: string) => name.startsWith('modelo-');
export const modelTitle = (title: string) => title.replace(/^Modelo:\s*/i, '').replace(/^./, (c) => c.toUpperCase());

export type Stage = 'falta' | 'animado' | 'exportado';

/** Posição e largura na linha do tempo, de 0 a 100. */
export type Bar = { left: number; width: number };

export type GalleryItem = {
  name: string;
  title: string;
  duration: number;
  stage: Stage;
  overlays: number;
  hasCaptions: boolean;
  speech: string;
  cuts: Bar[];
  motion: Bar[];
};

/** Exportação mais velha que o projeto não vale: o MP4 não tem as últimas mudanças. */
export const stageOf = (project: Project, updatedAt: number, exportedAt: number | null): Stage => {
  if (exportedAt !== null && exportedAt >= updatedAt) return 'exportado';
  return project.overlays.length ? 'animado' : 'falta';
};

export const galleryItem = (name: string, project: Project, updatedAt: number, exportedAt: number | null): GalleryItem => {
  const duration = outputDuration(project);
  const bar = (start: number, end: number): Bar => {
    const left = Math.min(100, Math.max(0, (100 * start) / duration));
    return { left, width: Math.min(100, Math.max(left, (100 * end) / duration)) - left };
  };
  const cuts = mapCuts(project);
  return {
    name,
    title: project.meta.title,
    duration,
    stage: stageOf(project, updatedAt, exportedAt),
    overlays: project.overlays.length,
    hasCaptions: project.captions.enabled && project.words.length > 0,
    speech: outputWords(project).map((w) => w.text.trim()).join(' '),
    cuts: cuts.length ? cuts.map((c) => bar(c.outStart, c.outEnd)) : [bar(0, duration)],
    motion: project.overlays.map((o) => bar(o.start, o.end)),
  };
};

export const stageLabel = (item: Pick<GalleryItem, 'stage' | 'overlays'>) => {
  if (item.stage === 'exportado') return 'Exportado';
  if (item.stage === 'falta') return 'Falta animar';
  return item.overlays === 1 ? '1 animação' : `${item.overlays} animações`;
};

/** Corta o texto na última palavra inteira que cabe. */
export const excerpt = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,.;:!?]+$/, '')}…`;
};

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Procura no título, no nome e na fala, sem ligar para acento ou maiúscula.
 * Devolve null quando não achou; `quote` traz o trecho quando o texto só aparece na fala.
 */
export const searchItem = (item: Pick<GalleryItem, 'name' | 'title' | 'speech'>, query: string): { quote?: string } | null => {
  const q = plain(query.trim());
  if (!q || plain(`${item.title} ${item.name}`).includes(q)) return {};
  const at = plain(item.speech).indexOf(q);
  if (at < 0) return null;
  // O trecho começa duas palavras antes do achado, para dar contexto.
  const words = item.speech.split(' ');
  const hit = plain(item.speech).slice(0, at).split(' ').length - 1;
  const from = Math.max(0, hit - 2);
  return { quote: `${from ? '…' : ''}${excerpt(words.slice(from).join(' '), 70)}` };
};

export const clock = (s: number) => {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** "hoje, 18:45", "ontem, 09:10" ou "12 dez". */
export const when = (ms: number, now = Date.now()) => {
  const d = new Date(ms);
  const day = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const days = Math.round((day(new Date(now)) - day(d)) / 86_400_000);
  const hour = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (days === 0) return `hoje, ${hour}`;
  if (days === 1) return `ontem, ${hour}`;
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(' de ', ' ').replace('.', '');
};
