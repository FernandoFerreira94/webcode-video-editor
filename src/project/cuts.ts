import type { Project } from './schema';
import { mapCuts, outputDuration } from './time';

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Divide o vídeo no momento t (tempo final). Retorna null se não há o que dividir ali. */
export const splitAt = (project: Project, t: number): Project | null => {
  const min = 1 / project.meta.fps;
  const cuts = mapCuts(project);
  // A tolerância aceita o primeiro quadro depois da emenda e recusa a própria emenda.
  const i = cuts.findIndex((c) => t - c.outStart > min * 0.9 && c.outEnd - t > min * 0.9);
  if (i < 0) return null;
  const at = round(cuts[i].start + (t - cuts[i].outStart));
  const next = cuts.map(({ start, end }) => ({ start, end }));
  next.splice(i, 1, { start: next[i].start, end: at }, { start: at, end: next[i].end });
  return { ...project, cuts: next };
};

/**
 * Apaga um trecho do vídeo e puxa o resto para fechar o buraco: o que estava só dentro do trecho sai,
 * o que atravessa encolhe. Retorna null se for o único trecho.
 */
export const removeCut = (project: Project, index: number): Project | null => {
  const cuts = mapCuts(project);
  const gone = cuts[index];
  if (!gone || cuts.length < 2) return null;
  const { outStart: a, outEnd: b } = gone;
  const frame = 1 / project.meta.fps;
  const eps = frame / 2; // marcadores ficam alinhados ao quadro, os cortes não
  const move = (t: number) => round(t <= a ? t : t >= b ? t - (b - a) : a);

  const next = { ...project, cuts: cuts.filter((_, i) => i !== index).map(({ start, end }) => ({ start, end })) };
  const duration = outputDuration(next);
  const span = <T extends { start: number; end: number }>(list: T[]) =>
    list.map((o) => ({ ...o, start: move(o.start), end: move(o.end) })).filter((o) => o.end - o.start >= frame * 0.9);

  return {
    ...next,
    overlays: span(project.overlays),
    camera: span(project.camera),
    // As duas emendas do trecho viram uma só: fica a transição da primeira.
    transitions: project.transitions
      .filter((t) => t.at <= a + eps || t.at > b + eps)
      .map((t) => ({ ...t, at: move(t.at) }))
      .filter((t) => t.at < duration - eps),
    sfx: project.sfx.filter((s) => s.at < a - eps || s.at >= b - eps).map((s) => ({ ...s, at: move(s.at) })),
    notes: project.notes.map((n) => ({ ...n, start: move(n.start), ...(n.end === undefined ? {} : { end: move(n.end) }) })),
  };
};

/**
 * Retira do vídeo final o que está entre dois momentos, em qualquer ordem, e fecha o buraco.
 * Retorna null se não há nada ali ou se sobraria um vídeo vazio.
 */
export const removeRange = (project: Project, from: number, to: number): Project | null => {
  const frame = 1 / project.meta.fps;
  const total = outputDuration(project);
  const a = Math.max(0, Math.min(from, to));
  const last = Math.max(from, to);
  // O cursor para no último quadro: marcar até ele quer dizer "até o fim".
  const b = last > total - frame * 1.5 ? total : last;
  if (b - a < frame * 0.9) return null;

  const first = splitAt(project, a) ?? project;
  const split = splitAt(first, b) ?? first;
  // splitAt não corta a menos de um quadro de uma emenda; a mesma folga vale aqui.
  const cuts = mapCuts(split);
  const inside = cuts.flatMap((c, i) => (c.outStart > a - frame && c.outEnd < b + frame ? [i] : []));
  if (!inside.length || inside.length === cuts.length) return null;
  // De trás para a frente, para o índice dos que faltam continuar valendo.
  return inside.reduceRight<Project>((p, i) => removeCut(p, i) ?? p, split);
};
