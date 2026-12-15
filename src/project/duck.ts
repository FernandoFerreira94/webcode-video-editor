import type { Word } from './schema';

const LOW = 0.4;
const FADE = 0.35;

/** Multiplicador da música no segundo `t`: 1 nas pausas, LOW enquanto há fala, com passagem suave entre os dois. */
export const musicDuck = (words: Word[], t: number): number => {
  let gap = Infinity;
  for (const w of words) {
    gap = Math.min(gap, Math.max(0, w.start - t, t - w.end));
    if (!gap || w.start > t + FADE) break;
  }
  return LOW + (1 - LOW) * Math.min(1, gap / FADE);
};
