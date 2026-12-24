import { bump, blink, clamp, go, lin, mix, mix3, out, pop, turn, type Uniform, type V3 } from '../objeto3d/timeline';
import type { NatalScene } from './shaders';
import type { State } from './timeline';
import { VOICES } from './vozes';

/**
 * Reel "Agenda de Natal": uma troca por compasso, a 121 bpm. O primeiro tempo forte cai em 1,594 s, onde ele está no trecho
 * de 30 s de "Jingle Bell Rock" a partir de 0:06 no Instagram: dá para trocar a trilha por ela sem perder a batida.
 */
export const BEAT = 60 / 121;
export const FIRST = 1.594;
export const DURATION = 30;
/** Compasso `n` (o 1 é o primeiro tempo forte; o 0 é a entrada), a partir da batida `beat`. */
export const at = (n: number, beat = 0) => FIRST + ((n - 1) * 4 + beat) * BEAT;

/** Quem fala em cada compasso do fim. A posição na lista é a do shader (MOB). */
export const CAST = ['topete', 'rabo', 'dino', 'bone', 'barba'] as const;
export const SPEECH = { topete: at(7), rabo: at(8), dino: at(9), bone: at(10), barba: at(11), bubbly: at(12), todos: at(13) } as const;
/** A fala entra logo depois do tempo forte, quando quem fala já apareceu. */
export const VOICE_LAG = 0.05;
export const CUTS: [number, NatalScene][] = [[0, 'agendaCasa'], [at(2), 'agendaPanetone'], [at(3), 'agendaPresente'], [at(5), 'turma']];

const smooth = (x: number) => x * x * (3 - 2 * x);
/** Quantas batidas se passaram; negativo na entrada. */
const beats = (t: number) => (t - FIRST) / BEAT;
const frac = (x: number) => x - Math.floor(x);
/** Tranco em cada batida: sobe em 60 ms, no tempo, e apaga antes da próxima. Subir de uma vez deixaria a imagem dupla naquele quadro. */
export const pulse = (t: number) => {
  const x = frac(beats(t) + 0.06);
  return smooth(Math.min(1, x / 0.12)) * Math.exp(-5.5 * Math.max(0, x - 0.12));
};
export const wave = (t: number) => Math.abs(Math.sin(Math.PI * beats(t)));
export const squish = (t: number, when: number, force = 0.16) => 1 - force * bump(t, when, 0.16) + 0.6 * force * bump(t, when + 0.16, 0.2);
const sized = (s: number, h: number) => [s / Math.sqrt(h), s * h, s / Math.sqrt(h)];
const spin = (t: number, when: number) => Math.PI * 2 * go(t, when - 0.1, when + 0.75, (x) => 1 - (1 - x) ** 2.6);

export const mouthOf = (name: keyof typeof VOICES, since: number) => {
  const f = since * 30;
  const line = VOICES[name];
  if (f < 0 || f >= line.length - 1) return 0;
  const i = Math.floor(f);
  return mix(+line[i], +line[i + 1], f - i) / 9;
};
const talk = (name: (typeof CAST)[number] | 'bubbly', t: number) =>
  Math.max(mouthOf(name, t - SPEECH[name] - VOICE_LAG), mouthOf(`todos-${name}`, t - SPEECH.todos - VOICE_LAG));

// ---------- câmera ----------
export type Shot = { eye: V3; at: V3; tan: number };
export const orbit = (target: V3, dist: number, yaw: number, lift: number, tan: number): Shot => ({
  eye: [target[0] + dist * Math.sin(yaw) * Math.cos(lift), target[1] + dist * Math.sin(lift), target[2] + dist * Math.cos(yaw) * Math.cos(lift)], at: target, tan,
});
const wide = (yaw: number, lift: number, tan = 0.25): Shot => orbit([0.36, 2.15, 0.4], 20, yaw, lift, tan);
const face = (x: number, z: number, yaw: number, lift: number): Shot => orbit([x, 0.70, z], 9, yaw, lift, 0.158);
/** De que lado a câmera olha cada um: por fora do palco, para o vizinho não cobrir o rosto. */
const SOLO = [-0.16, 0.30, -0.52, 0.26, 0.04];
/** Um enquadramento por compasso; a virada de um para o outro termina logo depois do tempo forte. */
const SHOTS: Shot[] = [
  wide(0.02, 0.06, 0.262), wide(-0.16, 0.05), wide(0.17, 0.10), wide(-0.14, 0.16), wide(0.0, 0.05),
  orbit([0.36, 2.25, 0], 20, 0.16, 0.05, 0.262), orbit([0.36, 2.35, 0], 20, -0.10, 0.03, 0.245),
  face(-0.95, 1.05, SOLO[0], 0.05), face(1.96, 0.30, SOLO[1], 0.05), face(-1.78, 0.30, SOLO[2], 0.02), face(0.95, 1.05, SOLO[3], 0.0), face(0, 1.45, SOLO[4], 0.07),
  orbit([0, 1.62, 0.2], 14, 0, 0.05, 0.145), orbit([0, 1.75, 0.4], 20, 0, 0.09, 0.232), { eye: [0, 3.3, 27.2], at: [0, 0.65, 0], tan: 0.25 },
];
const WHIP = [0, 0.30, 0.30, 0.30, 0.30, 0.34, 0.34, 0.40, 0.40, 0.40, 0.44, 0.40, 0.44, 0.5, 1.0];
const camera = (t: number) => {
  const bar = clamp(Math.floor(beats(t + 0.24) / 4) + 1, 0, SHOTS.length - 1);
  const [a, b] = [SHOTS[Math.max(0, bar - 1)], SHOTS[bar]];
  const start = bar === 14 ? at(14) : at(bar) - 0.55 * WHIP[bar];
  const k = bar ? go(t, start, start + WHIP[bar]) : 1;
  const shown = bar === 14 && t < at(14) ? 0 : k;
  // Empurrão leve em cada batida e avanço lento dentro do compasso: a câmera nunca fica parada.
  const drift = bar < 13 ? 1 - 0.035 * lin(t, at(bar), at(bar + 1)) * shown : 1;
  const zoom = (1 - 0.014 * pulse(t)) * (bar > 0 && bar < 13 ? drift : 1);
  return { uEye: mix3(a.eye, b.eye, shown), uAt: mix3(a.at, b.at, shown), uTan: mix(a.tan, b.tan, shown) * zoom };
};

// ---------- a Bolha, que pula e transforma as coisas ----------
export const STAND = 0.88;
export const SIDE: V3 = [1.72, 0, 2.3];
/** Palco da Bolha no fim: em cima do presente. */
export const STAGE = { x: 0, z: 0.15, size: 0.44 };
export const STAGE_TOP = 2.08 * STAGE.size;
const LEAPS = [at(1), at(2), at(3), at(4), at(5), at(6)];
const eyes = (t: number, ...when: number[]) => blink(t, ...when);
const bolha = (t: number) => {
  const onStage = t > at(7, 0.6);
  const up = go(t, at(12) - 0.06, at(12) + 0.30, pop);
  // Pula na última batida do compasso e cai no tempo forte: é a queda dela que muda o objeto.
  const leap = LEAPS.reduce((s, when) => s + 0.78 * bump(t, when - 0.92 * BEAT, 0.92 * BEAT), 0);
  const party = t >= at(13) ? 0.20 * wave(t) : 0;
  const h = (LEAPS.reduce((s, when) => s * squish(t, when, 0.2), 1) * (1 - 0.055 * pulse(t)) + 0.02 * wave(t)) * (onStage ? 1 - 0.22 * bump(t, at(12) + 0.24, 0.2) : 1);
  const s = onStage ? 0.62 * Math.max(0.03, up) : 0.78;
  const lean = 0.07 * Math.sin((Math.PI * beats(t)) / 2);
  return {
    uBolha: onStage ? [STAGE.x, STAGE_TOP * go(t, at(12) - 0.1, at(12) + 0.25, pop) + STAND * s + party, STAGE.z] : [SIDE[0], STAND * s + leap + 0.05 * wave(t), SIDE[2]],
    uBolhaS: onStage && t < at(12) - 0.1 ? 0 : s,
    uBolhaR: turn(onStage ? 0 : -0.22, -0.03, lean),
    uBolhaTalk: talk('bubbly', t),
    uFace: [eyes(t, at(1, 2.3), at(3, 1.4), at(5, 2.2), at(6, 3.1), at(12, 3.2), at(14, 1.4)), 0, h],
  };
};

// ---------- cenas ----------
const NIGHT = { uFloor: 0, uClip: 99, uGlass: 0, uGust: 0, uSpark: [0, 0, 0, 0], uBall: 0, uSink: 0, uLit: [1, 1, 1, 1], uRaisin: 0, uLid: 0, uHeart: [0, 0, 0, 0], uHeartR: [0, 0], uScreen: 0 };
const scene = (id: NatalScene, t: number, uniforms: Record<string, Uniform>): State => ({ scene: id, uniforms: { ...NIGHT, ...camera(t), ...bolha(t), ...uniforms } });
/** O objeto também dança: abaixa um pouco em cada batida. */
const groove = (t: number, ...hits: number[]) => hits.reduce((s, when) => s * squish(t, when, 0.13), 1) * (1 - 0.03 * pulse(t));
const HOUSE = -0.36;
const lampAt = (m: number): V3 => [mix(-0.4, 1.0, m), mix(1.2, 1.4, m), 3.2];

const agendaCasa = (t: number) => {
  const m = go(t, at(1) - 0.04, at(1) + 0.4, smooth);
  const land = at(0, 2);
  const fall = lin(t, -0.35, land);
  const drop = 6.2 * (1 - fall ** 2) + 0.5 * bump(t, land, 0.34);
  const screen = go(t, at(0, 3), at(0, 3) + 0.12) * (1 - 0.3 * bump(t, at(0, 3) + 0.12, 0.14));
  const lit = [1, 2, 2.5, 3].map((b) => go(t, at(1, b), at(1, b) + 0.08));
  return scene('agendaCasa', t, {
    uMorph: m, uSink: -drop, uScreen: screen,
    uSize: sized(1.04, groove(t, land, at(1) + 0.3)),
    uTurn: turn(mix(0.34 - 0.9 * (1 - fall), HOUSE, m) + spin(t, at(1)) + spin(t, at(2)), 0, 0.10 * (1 - fall)),
    uLit: lit,
    uLamp: [...lampAt(0), 1.2 + 0.9 * screen * (1 - m) + 0.8 * lit.reduce((a, b) => a + b, 0) * 0.25 * m],
  });
};

const agendaPanetone = (t: number) => {
  const m = go(t, at(2) - 1e-6, at(2) + 0.4, smooth);
  const jump = at(2, 2);
  return scene('agendaPanetone', t, {
    uMorph: m,
    uSize: sized(1.04, groove(t, at(1) + 0.3, at(2) + 0.3, jump)),
    uTurn: turn(mix(HOUSE, 0, m) + spin(t, at(2)) + spin(t, at(3))),
    uRaisin: 0.72 * bump(t, jump, 0.46) + 0.3 * bump(t, at(2, 3), 0.36),
    uLamp: [...lampAt(m), 2.0],
  });
};

const HEART_Y = 2.3;
const agendaPresente = (t: number) => {
  const m = go(t, at(3) - 1e-6, at(3) + 0.4, smooth);
  const open = at(3, 2);
  const lid = go(t, open, open + 0.45, pop);
  const rise = go(t, open + 0.05, at(3, 3.6), out);
  const sink = go(t, at(4) - 0.28, at(4) + 0.2, smooth);
  const hug = at(4, 1);
  const meet = go(t, hug - 0.3, hug, (x) => x ** 2.4);
  const light = go(t, at(4, 3), at(5) - 0.02, smooth);
  const beat = 0.12 * bump(t, hug, 0.28) + 0.10 * bump(t, at(4, 2), 0.28) + 0.08 * bump(t, at(4, 3), 0.24);
  const y = mix(mix(0.9, 2.9, rise), HEART_Y, sink);
  return scene('agendaPresente', t, {
    uMorph: m, uSink: 5.6 * sink,
    uSize: sized(1.04, groove(t, at(2) + 0.3, at(3) + 0.3, open - 0.16)),
    uTurn: turn(spin(t, at(3)) + spin(t, at(2)) + 0.42 * m),
    uLid: 2.05 * lid,
    uHeart: [y, mix(mix(0.3, 0.8, rise), 1.42, sink) * go(t, open, open + 0.12) * (1 + beat) * mix(1, 0.8, light), mix(mix(0.12, 0.42, rise), 0, meet) - 0.02 * bump(t, hug, 0.2), light],
    uHeartR: [0.35 * Math.sin((t - hug) * 3.1) * (1 - light) * go(t, open, hug), -0.30 * rise * (1 - meet) + 0.05 * bump(t, hug, 0.25)],
    uSpark: [0, HEART_Y, 0, light],
    uBall: 0.10 * light,
    uLamp: [mix(1.0, 0, lid), mix(1.4, y, lid), mix(3.2, mix(1.2, 0.6, light), lid), mix(2.0, 2.2, lid) - 0.6 * light],
  });
};

/** Lugar de cada um no palco (o mesmo MOB do shader), giro para a câmera e batida em que aparece. */
export const PLACES: { x: number; z: number; yaw: number }[] = [{ x: -0.95, z: 1.05, yaw: -0.06 }, { x: 1.78, z: 0.3, yaw: 0.12 }, { x: -1.78, z: 0.3, yaw: -0.12 }, { x: 0.95, z: 1.05, yaw: 0.06 }, { x: 0, z: 1.45, yaw: 0 }];
const TREE = { x: 0, z: -1.25, size: 0.88 };
const TREE_TOP = 3.8;
const turma = (t: number) => {
  const up = go(t, at(5), at(6), smooth);
  const star = go(t, at(6), at(6) + 0.42, pop);
  const close = at(14);
  const solo = CAST.findIndex((name) => t >= SPEECH[name] - 0.1 && t < SPEECH[name] + 4 * BEAT - 0.1);
  const mob = CAST.flatMap((name, i) => {
    const when = SPEECH[name] - 0.10;
    if (t < when) return [0, 0, 1, 0];
    const rise = go(t, when, when + 0.42, pop);
    // Um pula na batida, o vizinho no contratempo; na hora do "todos", os seis pulam juntos.
    const party = t >= at(13) - 0.05;
    const hop = party ? 0.24 * wave(t) : 0.045 * Math.abs(Math.sin(Math.PI * (beats(t) + (i % 2) / 2)));
    const h = (1 - 0.07 * pulse(t)) * squish(t, when + 0.34, 0.16) * (1 + 0.10 * talk(name, t));
    return [-1.35 * (1 - rise) + 0.42 * bump(t, when + 0.05, 0.36) + hop, h, eyes(t, SPEECH[name] + 2.6 * BEAT, at(13, 2.6 + 0.3 * i), at(14, 2 + 0.35 * i)), talk(name, t)];
  });
  const lamp: V3 = solo >= 0 ? [PLACES[solo].x + 0.55, 1.35, PLACES[solo].z + 1.35] : t >= at(12) - 0.1 ? [0.5, 2.3, 2.4] : [mix(0, 0.4, up), mix(HEART_Y, 2.2, up), mix(0.6, 1.6, up)];
  const party = go(t, at(6), at(6) + 0.6);
  return scene('turma', t, {
    uClip: t < close ? 99 : mix(59, 2.8, go(t, close, close + 0.95, out)),
    uGlass: go(t, close + 0.4, close + 1.0),
    uGust: 0.35 * go(t, at(14, 1), DURATION + 0.5, out),
    uBase: -3.2 * (1 - go(t, close + 0.45, close + 1.1, pop)),
    uTree: [TREE.x, TREE.z, TREE.size, 0.35 * Math.sin((t - 11) * 0.45)],
    uTier: [0, 1, 2, 3].map((b) => go(t, at(5, b) - (b ? 0.1 : 0), at(5, b) + 0.36, pop)),
    uDeco: go(t, at(6) + 0.05, at(6) + 0.55, pop),
    uStar: clamp(star),
    uStarR: turn(Math.PI * 2 * go(t, at(6), at(6) + 1.0, out) + 0.35 * Math.sin((t - at(6)) * 1.3)),
    uSpark: [0, mix(HEART_Y, TREE_TOP * TREE.size + 0.16, up) + 0.25 * bump(t, at(6) - 0.3, 0.3), mix(0, TREE.z, up), mix(1.0, 0.45, star) * (1 + 0.45 * party * pulse(t))],
    uBall: mix(0.136, 0.10, up),
    uStage: [STAGE.x, STAGE.z, STAGE.size, t < at(12) - 0.1 ? 0 : go(t, at(12) - 0.1, at(12) + 0.25, pop)],
    uMob: mob,
    uMobR: PLACES.flatMap(({ yaw }, i) => [mix(-SOLO[i] * 0.8, yaw, go(t, at(12) - 0.3, at(13))) + 0.08 * Math.sin(t * 2.1 + i * 1.7), 0.09 * Math.sin((Math.PI * beats(t)) / 2 + (i % 2) * Math.PI)]),
    uKind: solo,
    uBurst: solo < 0 ? [0, 0, 0, 0] : [PLACES[solo].x, 0.75, PLACES[solo].z - 0.35, t - SPEECH[CAST[solo]] - 0.02],
    uLamp: [...lamp, solo >= 0 ? 1.35 : t >= at(12) - 0.1 ? 1.9 : mix(1.6, 2.4, party)],
  });
};

export const stateAt = (time: number): State => {
  const t = clamp(time, 0, DURATION);
  const id = CUTS.filter(([when]) => t >= when).at(-1)![1] as 'agendaCasa' | 'agendaPanetone' | 'agendaPresente' | 'turma';
  const state = { agendaCasa, agendaPanetone, agendaPresente, turma }[id](t);
  return { ...state, uniforms: { ...state.uniforms, uTime: t } };
};
