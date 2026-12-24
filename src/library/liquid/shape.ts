import type { Drop } from './LiquidFilter';

/** Contas do vidro líquido, sem React: dependem só dos números que recebem. */

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smoother = (x: number) => x * x * x * (x * (6 * x - 15) + 10);

export type LensStop = { x: number; y: number; at: number };

/** Lugar da lente no segundo `t`, na mesma escala das paradas. Está parada em cada uma no instante marcado. */
export const lensAt = (stops: LensStop[], t: number, travel: number) => {
  const sorted = [...stops].sort((a, b) => a.at - b.at);
  let pos = sorted[0];
  for (const next of sorted.slice(1)) {
    // Duas paradas perto demais encurtam a viagem, em vez de a lente saltar.
    const start = Math.max(pos.at, next.at - travel);
    const p = smoother(clamp((t - start) / Math.max(0.05, next.at - start)));
    if (p < 1) return { x: pos.x + (next.x - pos.x) * p, y: pos.y + (next.y - pos.y) * p };
    pos = next;
  }
  return { x: pos.x, y: pos.y };
};

/** Gota em movimento: estica para onde vai e afina do outro lado, sem mudar de área. `speed` em px por quadro. */
export const stretch = (vx: number, vy: number) => {
  const s = Math.max(-0.22, Math.min(0.22, (Math.abs(vx) - Math.abs(vy)) / 180));
  return { sx: 1 + s, sy: 1 / (1 + s) };
};

/**
 * Uma gota que vira várias, empilhadas. `q` vai de 0 (uma só, no meio) a 1 (separadas).
 * As de fora saem primeiro: é o que deixa o fio de vidro entre elas antes de soltar.
 */
export const splitDrops = (count: number, q: number, box: { width: number; pill: number; gap: number; seed: number }): Drop[] => {
  const full = count * box.pill + (count - 1) * box.gap;
  const middle = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const late = middle ? 0.18 * (1 - Math.abs(i - middle) / middle) : 0;
    const k = clamp((q - late) / (1 - late));
    const w = box.seed + (box.width - box.seed) * k;
    const y = full / 2 - box.pill / 2 + (i - middle) * (box.pill + box.gap) * k;
    return { x: (box.width - w) / 2, y, w, h: box.pill, r: box.pill / 2 };
  });
};
