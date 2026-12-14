import type { Overlay } from './schema';

export type Place = NonNullable<Overlay['place']>;
export const ORIGINAL: Place = { x: 0, y: 0, scale: 1 };
const MIN_SCALE = 0.1;
const MAX_SCALE = 5;

const round = (n: number) => Math.round(n * 10000) / 10000;

/**
 * Muda o tamanho mantendo parado o centro visível do elemento (center, 0 a 1 na tela).
 * A escala é feita a partir do meio da tela; sem esta conta, o elemento "fugiria" ao crescer.
 */
export const resizeAround = (p: Place, center: { x: number; y: number }, scale: number): Place => {
  const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
  const axis = (offset: number, c: number) => round(c - 0.5 - ((c - 0.5 - offset) / p.scale) * s);
  return { x: axis(p.x, center.x), y: axis(p.y, center.y), scale: round(s) };
};

/** Arrasta o elemento: o centro não sai da tela e gruda no meio quando chega perto. */
export const moveBy = (p: Place, center: { x: number; y: number }, dx: number, dy: number, snap = 0.015) => {
  const axis = (c: number, d: number) => {
    const next = Math.min(1, Math.max(0, c + d));
    const snapped = Math.abs(next - 0.5) < snap;
    return { delta: (snapped ? 0.5 : next) - c, snapped };
  };
  const x = axis(center.x, dx);
  const y = axis(center.y, dy);
  return { place: { ...p, x: round(p.x + x.delta), y: round(p.y + y.delta) }, snapX: x.snapped, snapY: y.snapped };
};

export const placeTransform = (p?: Place) => (p ? `translate(${p.x * 100}%, ${p.y * 100}%) scale(${p.scale})` : undefined);
