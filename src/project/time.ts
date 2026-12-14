import type { Cut, Project, Word } from './schema';

export type MappedCut = Cut & { outStart: number; outEnd: number };

/** Segmentos mantidos do bruto, com a posição de cada um no vídeo final. */
export const mapCuts = (project: Project): MappedCut[] => {
  const cuts =
    project.cuts.length > 0
      ? project.cuts
      : project.source
        ? [{ start: 0, end: project.source.duration }]
        : [];
  let cursor = 0;
  return cuts.map((c) => {
    const len = c.end - c.start;
    const mapped = { ...c, outStart: cursor, outEnd: cursor + len };
    cursor += len;
    return mapped;
  });
};

export const outputDuration = (project: Project): number => {
  if (project.durationOverride) return project.durationOverride;
  const cuts = mapCuts(project);
  return cuts.length ? cuts[cuts.length - 1].outEnd : 5;
};

/** Converte um tempo do bruto para o vídeo final. Retorna null se caiu num trecho cortado. */
export const sourceToOutput = (t: number, cuts: MappedCut[]): number | null => {
  for (const c of cuts) {
    if (t >= c.start && t <= c.end) return c.outStart + (t - c.start);
  }
  return null;
};

/** Palavras no tempo do vídeo final, sem as que foram cortadas. */
export const outputWords = (project: Project): Word[] => {
  const cuts = mapCuts(project);
  // Sem vídeo bruto (ex.: demo/vitrine) as palavras já estão no tempo final.
  if (cuts.length === 0) return project.words;
  return project.words.flatMap((w) => {
    // Palavra que começa exatamente no fim de um trecho pertence ao trecho seguinte.
    const inside = cuts.find((c) => w.start >= c.start && w.start < c.end);
    if (!inside) return [];
    const s = inside.outStart + (w.start - inside.start);
    const e = sourceToOutput(w.end, cuts);
    return [{ text: w.text, start: s, end: e ?? s + (w.end - w.start) }];
  });
};
