import { bump, clamp, go, lin, mix, out, pop } from '../objeto3d/timeline';

/** Grade da música (scripts/make-natal-pop.py): 128 bpm, 8 compassos. */
export const DURATION = 15;
export const BEAT = 60 / 128;
export const at = (bar: number, beat = 0) => (bar * 4 + beat) * BEAT;

/** Troca de palavra, a pausa antes da virada, a virada (a bola estoura) e a assinatura. */
export const SWAP = at(1);
export const SWAP2 = at(2);
export const HUSH = at(3, 2.8);
export const DROP = at(4);
export const SIGN = at(5, 2);
/** Fala "Desejamos um feliz Natal!" (voz/natal/desejamos.mp3): entra na pausa da música, e o "feliz" cai logo depois da virada. */
export const VOICE = 6.66;
export const isTalking = (t: number) => t > VOICE + 0.09 && t < VOICE + 1.52;

export type Uniforms = Record<string, number | number[]>;

const pulse = (t: number) => Math.exp(-5.5 * ((t / BEAT) % 1));
const hash = (n: number) => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

/** A bola desce, balança e assenta; na pausa ela treme e incha até estourar. */
const ORB = { x: 0, y: 0.6, r: 0.62, pivot: 2.5 };
export const orbAt = (t: number) => {
  if (t >= DROP) return { x: 0, y: ORB.y, r: 0, tilt: 0 };
  const swing = 0.17 * Math.exp(-t * 0.32) * Math.cos((Math.PI * t) / (2 * BEAT) + 0.5) + 0.012 * Math.sin(t * 2.3);
  const shake = go(t, HUSH, DROP) * 0.012 * Math.sin(t * 95);
  const tilt = swing * (1 - lin(t, HUSH - 0.4, HUSH + 0.1)) + shake;
  const L = ORB.pivot - ORB.y + 0.55 * (1 - go(t, -0.35, 0.75, pop));
  return {
    x: L * Math.sin(tilt),
    y: ORB.pivot - L * Math.cos(tilt) + 0.012 * pulse(t) - 0.06 * go(t, HUSH, DROP),
    r: ORB.r * (1 + 0.012 * pulse(t) + 0.13 * go(t, HUSH, DROP) ** 2),
    tilt,
  };
};

/** Gotas do estouro: saem para todos os lados, caem um pouco e somem pequenas. */
const beads = (t: number) =>
  Array.from({ length: 28 }, (_, i) => {
    const age = t - DROP;
    const life = 0.9 + 0.9 * hash(i + 60);
    if (age < 0 || age > life) return [0, 0, 0];
    const a = (i / 28) * Math.PI * 2 + hash(i) * 0.5;
    const far = (0.55 + 0.95 * hash(i + 20)) * out(clamp(age / 1.1));
    const r = (0.022 + 0.062 * hash(i + 40) ** 2) * go(age, 0, 0.08) * (1 - go(age, life * 0.45, life));
    return [Math.cos(a) * (0.5 + far) * 0.92, ORB.y + Math.sin(a) * (0.5 + far) - 0.42 * age * age, r];
  }).flat();

/** Onde a frase mora antes e depois da virada. */
const LOW = -0.67;
const HIGH = 0.87;

const swapAt = (t: number, when: number) => go(t, when - 0.26, when + 0.2);
const word = (t: number): { uWord: number[]; uWordAt: number[] } => {
  if (t < DROP) {
    const [a, b] = t < (SWAP + SWAP2) / 2 ? [0, 1] : [1, 2];
    const k = swapAt(t, a === 0 ? SWAP : SWAP2);
    const born = go(t, 0.02, 0.55, pop);
    const melt = go(t, HUSH - 0.32, HUSH + 0.12);
    const goo = 4 * k * (1 - k) + (1 - lin(t, 0.1, 0.6)) + melt;
    const beat = bump(t, SWAP, 0.3) + bump(t, SWAP2, 0.3);
    return {
      uWord: [a, b, k, 0.011 + 0.03 * 4 * k * (1 - k) - 0.02 * (1 - lin(t, 0, 0.35)) - 0.12 * melt * melt],
      uWordAt: [0, LOW + 0.3 * melt * melt, melt >= 1 ? 0 : born * (1 + 0.035 * beat) * (1 - 0.45 * melt), 0.016 * goo],
    };
  }
  const age = t - DROP;
  const grow = 0.35 + 0.65 * pop(clamp(age / 0.8));
  return {
    uWord: [3, 3, 0, 0.012 + 0.03 * Math.exp(-age * 9)],
    uWordAt: [0, mix(ORB.y, HIGH, go(t, DROP, DROP + 0.42, out)), grow * (1 + 0.010 * pulse(t)), 0.03 * Math.exp(-age * 5.5)],
  };
};

export const PILL = { y: -0.93, w: 0.64, h: 0.125 };
export const signAt = (t: number) => go(t, SIGN, SIGN + 0.7, pop);

export const uniformsAt = (time: number): Uniforms => {
  const t = clamp(time, 0, DURATION);
  const orb = orbAt(t);
  const hush = go(t, HUSH - 0.1, HUSH + 0.15) * (1 - lin(t, DROP - 0.02, DROP + 0.03));
  const s = signAt(t);
  return {
    uTime: t,
    uPulse: t > HUSH && t < DROP ? 0 : pulse(t) * (t >= DROP ? 1 : 0.6) * (1 - lin(t, at(7), DURATION)),
    uGlow: mix(1, 0.4, hush) * (t >= DROP ? 1.12 : 1),
    uFlash: t >= DROP ? Math.exp(-(t - DROP) * 5.2) : 0,
    uCam: [0.05 * Math.sin(t * 0.42 + 0.4), -0.05 + 0.10 * (t / DURATION) + 0.14 * go(t, DROP - 0.05, DROP + 1.2, out)],
    uOrb: [orb.x, orb.y, orb.r, -orb.tilt],
    ...word(t),
    uPill: [0, PILL.y - 0.25 * (1 - s), PILL.w * Math.min(1, 0.3 + 0.7 * s) * (s > 0 ? 1 : 0), PILL.h * Math.min(1.05, s)],
    uBeads: beads(t),
    uParty: go(t, DROP - 0.02, DROP + 0.5, out),
    uTint: [1.65, 1.46, 1.42],
  };
};

/** A mascote, em pixels do quadro de 1080 × 1920: dentro da bola até a virada, solta e grande depois. */
export const bolhaAt = (time: number) => {
  const t = clamp(time, 0, DURATION);
  const px = 540;
  if (t < DROP) {
    const o = orbAt(t);
    const hop = 26 * bump((t / BEAT) % 2, 0, 1);
    const size = 390 * (o.r / ORB.r) * go(t, -0.3, 0.5, pop);
    return { x: 540 + o.x * px, y: 960 - o.y * px + 24 - hop, size, turn: -o.tilt * 24, squash: -0.05 * bump((t / BEAT) % 2, 1, 0.45) };
  }
  const age = t - DROP;
  const leap = go(t, DROP, DROP + 0.5, out);
  const settled = lin(age, 0.75, 1.1);
  const beat = (t / BEAT) % 2;
  const hop = settled * 36 * bump(beat, 0, 0.95) * (1 - 0.7 * lin(t, at(7), at(7, 2)));
  return {
    x: 540,
    y: mix(960 - ORB.y * px, 1115, leap) - 60 * bump(age, 0.1, 0.5) - hop,
    size: mix(390, 520, go(age, 0, 0.7, pop)),
    turn: settled * 3.2 * Math.sin((Math.PI * t) / (2 * BEAT)),
    squash: -0.10 * bump(age, 0.6, 0.3) - settled * 0.045 * bump(beat, 0.92, 0.5) + 0.06 * bump(age, 0.08, 0.4),
  };
};
