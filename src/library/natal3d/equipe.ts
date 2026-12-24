import { blink, bump, clamp, go, lin, mix, mix3, out, pop, turn, type V3 } from '../objeto3d/timeline';
import { at, BEAT, CAST, mouthOf, orbit, PLACES, pulse, SIDE, squish, STAGE, STAGE_TOP, STAND, stateAt as agendaAt, VOICE_LAG, wave, type Shot } from './agenda';
import type { State } from './timeline';

/**
 * Story "A equipe deseja" (15 s): a árvore acende, a turma chega na batida, a Bubbly fala e o globo se fecha.
 * Anda na mesma grade de compassos da agenda, cinco compassos antes dela: a árvore e a neve saem prontas de lá.
 */
export const DURATION = 15;
const AHEAD = at(6) - at(1);
/** Momentos do story: chegada da turma, fala da Bubbly, todos juntos e o globo. */
export const TEAM = at(2);
export const SPEAK = at(5);
export const ALL = at(6);
export const GLOBE = at(6, 2);
/** Um integrante por batida, alternando os lados do palco. */
const ORDER = ['bone', 'topete', 'rabo', 'dino', 'barba'] as const;
export const arrival = (name: (typeof CAST)[number]) => at(2, ORDER.indexOf(name));

const talk = (name: (typeof CAST)[number] | 'bubbly', t: number) =>
  Math.max(name === 'bubbly' ? mouthOf('bubbly', t - SPEAK - VOICE_LAG) : 0, mouthOf(`todos-${name}`, t - ALL - VOICE_LAG));

// A turma fica na parte de baixo do quadro: em cima mora o vidro com o texto.
const GROUP = orbit([0, 2.35, 0.4], 20, 0, 0.09, 0.235);
const SHOTS: [number, number, Shot][] = [
  [0, 0, orbit([0.36, 2.5, 0], 20, 0.16, 0.05, 0.262)],
  [at(1) - 0.2, 0.6, orbit([0.36, 2.6, 0], 20, -0.1, 0.03, 0.25)],
  [TEAM - 0.3, 0.55, GROUP],
  [SPEAK - 0.3, 0.5, orbit([0, 2.0, 0.2], 14, 0, 0.05, 0.16)],
  [ALL - 0.3, 0.5, GROUP],
  [GLOBE, 1.1, { eye: [0, 3.3, 27.2], at: [0, 1.75, 0], tan: 0.275 }],
];
const camera = (t: number) => {
  let shot = SHOTS[0][2];
  for (const [start, length, next] of SHOTS.slice(1)) {
    const k = go(t, start, start + length);
    shot = { eye: mix3(shot.eye, next.eye, k), at: mix3(shot.at, next.at, k), tan: mix(shot.tan, next.tan, k) };
  }
  const drift = 1 - 0.05 * lin(t, TEAM, SPEAK) * (1 - go(t, SPEAK - 0.3, SPEAK + 0.2));
  return { uEye: shot.eye, uAt: shot.at, uTan: shot.tan * drift * (1 - 0.012 * pulse(t)) };
};

const bolha = (t: number) => {
  // O salto do chão para o presente termina no tempo forte.
  const up = lin(t, TEAM - 0.92 * BEAT, TEAM);
  const s = mix(0.78, 0.62, up);
  const lift = 0.78 * bump(t, at(1) - 0.92 * BEAT, 0.92 * BEAT) + 1.3 * bump(t, TEAM - 0.92 * BEAT, 0.92 * BEAT) + (t >= ALL ? 0.2 : 0.05) * wave(t);
  const top: V3 = [STAGE.x, STAGE_TOP * go(t, TEAM - 0.35, TEAM, out), STAGE.z];
  const h = squish(t, at(1), 0.2) * squish(t, TEAM, 0.22) * (1 - 0.055 * pulse(t));
  return {
    uBolha: [mix(SIDE[0], top[0], up), mix(0, top[1], up) + STAND * s + lift, mix(SIDE[2], top[2], up)],
    uBolhaS: s,
    uBolhaR: turn(-0.22 * (1 - up), -0.03, 0.07 * Math.sin((Math.PI * (t - at(1))) / BEAT / 2)),
    uBolhaTalk: talk('bubbly', t),
    uFace: [blink(t, 0.7, at(2, 2.4), at(4, 1.3), at(5, 3.4), at(6, 3.2)), 0, h],
  };
};

export const stateAt = (time: number): State => {
  const t = clamp(time, 0, DURATION);
  const base = agendaAt(t + AHEAD);
  const settle = go(t, TEAM - 0.3, TEAM + 0.3);
  const close = go(t, GLOBE, GLOBE + 0.95, out);
  return {
    ...base,
    uniforms: {
      ...base.uniforms, ...camera(t), ...bolha(t),
      uTime: t,
      uStage: [STAGE.x, STAGE.z, STAGE.size, t < TEAM - 0.35 ? 0 : go(t, TEAM - 0.35, TEAM, pop)],
      uMob: CAST.flatMap((name, i) => {
        const when = arrival(name) - 0.1;
        if (t < when) return [0, 0, 1, 0];
        const hop = t >= ALL - 0.05 ? 0.24 * wave(t) : 0.05 * wave(t + (i % 2) * BEAT * 0.5);
        return [
          -1.35 * (1 - go(t, when, when + 0.42, pop)) + 0.42 * bump(t, when + 0.05, 0.36) + hop,
          (1 - 0.07 * pulse(t)) * squish(t, when + 0.34) * (1 + 0.1 * talk(name, t)),
          blink(t, at(3, 1.5 + 0.7 * i), at(5, 0.4 + 0.6 * i), at(6, 2.6 + 0.3 * i)),
          talk(name, t),
        ];
      }),
      uMobR: PLACES.flatMap(({ yaw }, i) => [yaw + 0.08 * Math.sin(t * 2.1 + i * 1.7), 0.09 * Math.sin((Math.PI * (t - at(1))) / BEAT / 2 + (i % 2) * Math.PI)]),
      uKind: -1,
      uBurst: [0, 0, 0, 0],
      uLamp: [mix(0.4, 0.5, settle), mix(2.2, 2.3, settle), mix(1.6, 2.4, settle), mix(2.4, 1.9, settle)],
      uClip: t < GLOBE ? 99 : mix(59, 2.8, close),
      uGlass: go(t, GLOBE + 0.4, GLOBE + 1),
      uGust: 0.35 * go(t, GLOBE + 0.4, DURATION + 0.5, out),
      uBase: -3.2 * (1 - go(t, GLOBE + 0.45, GLOBE + 1.1, pop)),
    },
  };
};
