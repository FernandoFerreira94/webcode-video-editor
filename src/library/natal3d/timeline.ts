import { bump, blink, clamp, go, lin, mix, mix3, out, pop, turn, type Cells, type Uniform, type V3 } from '../objeto3d/timeline';
import type { NatalScene } from './shaders';

/** Tudo é função pura do tempo, contado em segundos de uma música a 96 bpm: batida = 0,625 s, compasso = 2,5 s. */
export const BEAT = 0.625;
export const DURATION = 30;
/** Começo de cada cena, sempre numa batida. Nas trocas, o objeto e a câmera são os mesmos dos dois lados. */
export const CUTS: [number, 'casa' | 'panetone' | 'presente' | 'arvore'][] = [[0, 'casa'], [8.75, 'panetone'], [12.5, 'presente'], [17.5, 'arvore']];
/** Momentos que a trilha, os sons e os textos seguem. */
export const HITS = { chimney: 3.75, windows: [4.375, 4.6875, 5, 5.3125], panetone: 8.75, raisins: 10.625, gift: 12.5, lid: 13.75, hug: 15.625, light: 16.875, tiers: [18.125, 18.75, 19.375, 20], star: 20, globe: 22.5, bolha: 23.75, shake: 27.5 } as const;

const EYE: V3 = [0, 3.5, 20];
const AT: V3 = [0, 2.3, 0];
const smooth = (x: number) => x * x * (3 - 2 * x);
const HOUSE_YAW = -0.42;
const HEART_Y = 2.35;

export type State = { scene: NatalScene; uniforms: Record<string, Uniform> };
const view = (eye: V3, at: V3) => ({ uEye: eye, uAt: at, uTan: 0.25, uFloor: 0 });
const NIGHT = { uClip: 99, uGlass: 0, uGust: 0, uSpark: [0, 0, 0, 0], uBall: 0, uLit: [1, 1, 1, 1], uRaisin: 0, uLid: 0, uFace: [1, 0, 1], uHeart: [0, 0, 0, 0], uHeartR: [0, 0] };
/** Volta inteira durante a troca de forma: o giro esconde a passagem de uma para a outra. */
const spin = (t: number, at: number) => Math.PI * 2 * go(t, at, at + 1.15, (x) => 1 - (1 - x) ** 2.6);
/** Amassa e estica na batida, sem mudar o volume. */
const squish = (t: number, at: number, force = 0.16) => 1 - force * bump(t, at, 0.24) + 0.6 * force * bump(t, at + 0.24, 0.26);
const sized = (s: number, h: number) => [s / Math.sqrt(h), s * h, s / Math.sqrt(h)];

/** Boca da chaminé da casa já girada, que é por onde a luz entra. */
const CHIMNEY: V3 = [0.72 * Math.cos(HOUSE_YAW) - 0.25 * Math.sin(HOUSE_YAW), 3.35, -0.25 * Math.cos(HOUSE_YAW) - 0.72 * Math.sin(HOUSE_YAW)];
const casa = (t: number): State => {
  const near = go(t, 0, 4.6, smooth);
  // A luz desce balançando como um floco e só acelera quando acha a chaminé.
  const p = lin(t, 0, HITS.chimney);
  const fall = 0.72 * p + 0.28 * p ** 5;
  const sway = (1 - p) ** 0.8;
  const spark: V3 = [mix(-0.5, CHIMNEY[0], smooth(p)) + 1.15 * sway * Math.sin(t * 2.3 + 0.6), mix(5.1, CHIMNEY[1] - 0.25, fall) + 0.16 * sway * Math.sin(t * 4.6), CHIMNEY[2] + 0.9 * sway];
  const gone = go(t, HITS.chimney - 0.04, HITS.chimney + 0.12);
  const lit = HITS.windows.map((w) => go(t, w, w + 0.12) * (1 - 0.35 * bump(t, w + 0.12, 0.2)));
  const inside = lit.reduce((a, b) => a + b, 0) / 4;
  const h = squish(t, HITS.chimney + 0.1, 0.10) * (1 + 0.02 * bump(t, 6.25, 0.4) + 0.02 * bump(t, 7.5, 0.4));
  return {
    scene: 'casa',
    uniforms: {
      ...NIGHT,
      ...view(mix3([0, 3.0, 24], EYE, near), mix3([0, 2.9, 0], AT, near)),
      uMorph: 0, uSink: 0, uSize: sized(1.08, h),
      uTurn: turn(HOUSE_YAW + 0.10 * Math.sin((t - 8.75) * 0.8)),
      uLit: lit,
      uSpark: [...spark, 1.0 * (1 - gone)],
      uBall: 0.085 * (1 - gone),
      uLamp: gone < 1 ? [...spark, 1.5 * (1 - gone)] : [0, 0.9, 2.3, 1.5 * inside],
    },
  };
};

const panetone = (t: number): State => {
  const m = go(t, HITS.panetone, HITS.panetone + 0.7, smooth);
  const h = squish(t, HITS.panetone + 0.75, 0.13) * squish(t, HITS.raisins - 0.2, 0.12);
  return {
    scene: 'panetone',
    uniforms: {
      ...NIGHT, ...view(EYE, AT),
      uMorph: m, uSink: 0, uSize: sized(1.08, h),
      uTurn: turn(mix(HOUSE_YAW, 0, m) + 0.10 * Math.sin((t - 8.75) * 0.8) * (1 - m) + spin(t, HITS.panetone) + 0.16 * Math.sin((t - 12.5) * 1.1) * m),
      uRaisin: 0.62 * bump(t, HITS.raisins, 0.55) + 0.16 * bump(t, HITS.raisins + 0.6, 0.3),
      uLamp: [mix(0, 1.8, m), mix(0.9, 1.4, m), mix(2.3, 3.2, m), mix(1.5, 1.9, m)],
    },
  };
};

const presente = (t: number): State => {
  const m = go(t, HITS.gift, HITS.gift + 0.65, smooth);
  const lid = go(t, HITS.lid, HITS.lid + 0.55, pop);
  const rise = go(t, HITS.lid + 0.1, HITS.lid + 1.0, out);
  const sink = go(t, HITS.lid + 0.95, HITS.hug + 0.1, smooth);
  const meet = go(t, HITS.hug - 0.42, HITS.hug, (x) => x ** 2.4);
  const light = go(t, HITS.light, 17.5, smooth);
  const beat = 0.10 * bump(t, HITS.hug, 0.3) + 0.07 * bump(t, HITS.hug + BEAT, 0.3);
  const h = squish(t, HITS.gift + 0.68, 0.12) * squish(t, HITS.lid - 0.24, 0.12);
  const y = mix(mix(0.9, 2.9, rise), HEART_Y, sink);
  return {
    scene: 'presente',
    uniforms: {
      ...NIGHT, ...view(EYE, AT),
      uMorph: m, uSink: 5.6 * sink, uSize: sized(1.08, h),
      uTurn: turn(spin(t, HITS.gift) + 0.45 * m + 0.16 * Math.sin((t - 12.5) * 1.1) * (1 - m)),
      uLid: 2.05 * lid,
      uHeart: [y, mix(mix(0.3, 0.8, rise), 1.32, sink) * go(t, HITS.lid, HITS.lid + 0.15) * (1 + beat) * mix(1, 0.8, light), mix(mix(0.12, 0.42, rise), 0, meet) - 0.02 * bump(t, HITS.hug, 0.2), light],
      uHeartR: [0.25 * Math.sin((t - HITS.hug) * 1.6) * (1 - light) * go(t, HITS.lid, HITS.hug), -0.30 * rise * (1 - meet) + 0.05 * bump(t, HITS.hug, 0.25)],
      uSpark: [0, HEART_Y, 0, light * 1.0],
      uLamp: [mix(1.8, 0, lid), mix(1.4, y, lid), mix(3.2, mix(1.2, 0.6, light), lid), mix(1.9, 2.2, lid) - 0.7 * light],
    },
  };
};

/** Da Bolha até o chão, em tamanhos dela. */
const STAND = 0.88;
const TREE_TOP = 3.62;
const arvore = (t: number): State => {
  const up = go(t, 17.5, HITS.star, smooth);
  const star = go(t, HITS.star, HITS.star + 0.5, pop);
  const globe = go(t, HITS.globe, HITS.globe + 1.1, smooth);
  const side = go(t, HITS.globe + 0.2, HITS.globe + 1.2, smooth);
  const size = mix(1, 0.90, side);
  const tree: V3 = [-0.78 * side, 0, -0.45 * side];
  // Cresce a partir da neve: subir por baixo mostraria o corpo do lado de fora do globo.
  const born = Math.max(0.04, go(t, HITS.bolha, HITS.bolha + 0.42, pop));
  const hop = 0.55 * bump(t, HITS.bolha, 0.55) + [25, 26.25, 28.75].reduce((s, at) => s + 0.24 * bump(t, at, 0.42), 0);
  const body = [HITS.bolha + 0.55, 25.42, 26.67, 29.17].reduce((s, at) => s * squish(t, at, 0.11), 1) * (1 + 0.012 * Math.sin(t * 5));
  const wobble = Math.sin((t - HITS.shake) * 21) * Math.exp(-(t - HITS.shake) * 3.2) * (t > HITS.shake ? 1 : 0);
  const s = 0.88;
  const eye: V3 = mix3(mix3(EYE, [0.8, 3.1, 19], go(t, 19, 22.5, smooth)), [0, 3.3, 27.2], globe);
  return {
    scene: 'arvore',
    uniforms: {
      ...NIGHT,
      ...view([eye[0] + 0.12 * wobble, eye[1], eye[2]], mix3(AT, [0.10 * wobble, 0.65, 0], globe)),
      uClip: t < HITS.globe ? 99 : mix(59, 2.8, go(t, HITS.globe, HITS.globe + 1.0, out)),
      uGlass: go(t, HITS.globe + 0.45, HITS.globe + 1.1),
      uGust: 0.35 * go(t, HITS.shake, DURATION + 0.5, out),
      uBase: -3.2 * (1 - go(t, HITS.globe + 0.5, HITS.globe + 1.2, pop)),
      uTree: [tree[0], tree[2], size, 0.35 * Math.sin((t - 20) * 0.45)],
      uTier: HITS.tiers.map((at) => go(t, at - 0.12, at + 0.5, pop)),
      uDeco: go(t, HITS.star + 0.3, HITS.star + 0.9, pop),
      uStar: clamp(star),
      uStarR: turn(Math.PI * 2 * go(t, HITS.star, HITS.star + 1.2, out) + 0.35 * Math.sin((t - 20) * 1.3)),
      uSpark: [tree[0] * 1, mix(HEART_Y, (TREE_TOP + 0.18) * size, up) + 0.25 * bump(t, HITS.star - 0.35, 0.35), tree[2], mix(1.0, 0.55, star) * (1 + 0.5 * bump(t, HITS.star, 0.6))],
      uBall: mix(0.127, 0.10, up),
      uBolha: [1.08, STAND * s * born + hop, 1.05],
      uBolhaS: t < HITS.bolha ? 0 : s * born,
      uBolhaR: turn(-0.10 + 0.08 * Math.sin(t * 2.2), -0.05, 0.06 * Math.sin(t * 2.51)),
      uFace: [blink(t, 24.75, 27.1), t >= 26.25 ? 1 : 0, body],
      uLamp: [tree[0] + 0.4 * up, mix(HEART_Y, 2.2, up), tree[2] + mix(0.6, 2.0, up), mix(1.5, 2.6, go(t, HITS.star, HITS.star + 0.8))],
    },
  };
};

export const stateAt = (time: number, _cells?: Cells): State => {
  const t = clamp(time, 0, DURATION);
  const scene = CUTS.filter(([at]) => t >= at).at(-1)![1];
  const state = { casa, panetone, presente, arvore }[scene](t);
  return { ...state, uniforms: { ...state.uniforms, uTime: t } };
};
