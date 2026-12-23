import type { SceneId } from './shaders';

/** Tudo é função pura do tempo, contado em segundos de uma música a 120 bpm: batida = 0,5 s, compasso = 2 s. */

export type Uniform = number | number[];
export type State = { scene: SceneId; uniforms: Record<string, Uniform>; /** Quanto a câmera correu, em alturas de tela por quadro. */ blur: [number, number] };
/** Centro e meia largura de cada letra de "bubbly", medidos na fonte. */
export type Cells = [number, number][];

export const DURATION = 40;
/** Começo de cada cena. As telas da Bubbly e os textos entram nestes tempos. */
export const CUTS: [number, SceneId][] = [[0, 'marca'], [6, 'celular'], [14, 'esteira'], [20, 'rua'], [26, 'caixa'], [32, 'mosaico']];
export const SCREENS = ['painel', 'calendario', 'quando', 'certo', 'agendado', 'conversa', 'vagas', 'pagamento', 'financeiro'] as const;
const S = Object.fromEntries(SCREENS.map((s, i) => [s, i])) as Record<(typeof SCREENS)[number], number>;

type V3 = [number, number, number];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const mix3 = (a: V3, b: V3, p: number): V3 => [mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p)];
const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const io = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const out = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const go = (t: number, a: number, b: number, ease = io) => ease(lin(t, a, b));
/** Passa um pouco do ponto e assenta em 1 no fim. */
const pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(9.5 * x) * (1 - x * x));
const bump = (t: number, at: number, len = 0.5) => (t < at || t > at + len ? 0 : Math.sin((Math.PI * (t - at)) / len));

/** Inversa do giro Y·X·Z, na ordem que o shader espera. */
export const turn = (y: number, x = 0, z = 0): number[] => {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)];
  return [
    cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx,
    cx * sz, cx * cz, -sx,
    -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx,
  ];
};

const camera = (eye: V3, at: V3, floor: number, tan = 0.25) => ({ uEye: eye, uAt: at, uFloor: floor, uTan: tan, uWall: -99, uShade: 1 });
const EYE: V3 = [0, 1.6, 20];
const FLOOR = -4.05;
const PHONE_Y = -0.72;

/** Chicotada entre duas cenas: acelera até o corte e freia do outro lado. O borrão vem da velocidade. */
const WHIP = 0.34;
const whip = (t: number, cut: number, reach: number) => {
  const u = (t - cut) / WHIP;
  if (Math.abs(u) >= 1) return { shift: 0, speed: 0 };
  const k = 1 - Math.abs(u);
  return { shift: -Math.sign(u || 1) * reach * k ** 3, speed: (3 * reach * k ** 2) / WHIP };
};

const marca = (t: number, cells: Cells): State => {
  const fall = Math.min(1, t / 0.5);
  const dropY = mix(3.9, 0, fall * fall) + 0.55 * bump(t, 0.5, 0.42);
  const speed = fall * (1 - lin(t, 0.46, 0.53));
  const stretch = 1 + 0.55 * speed - 0.42 * Math.exp(-((t - 0.53) ** 2) / 0.0022) + 0.12 * bump(t, 0.6, 0.3);
  // O nome desfaz o caminho da entrada: letras viram gotas, gotas viram uma só, e ela estica no celular.
  const split = go(t, 0.98, 1.5, out) * (1 - go(t, 3.98, 4.3));
  const melt = go(t, 4.2, 4.7);
  const spin = go(t, 4.1, 5.85, (x) => 1 - (1 - x) ** 2.2);
  return {
    scene: 'marca',
    blur: [0, 0],
    uniforms: {
      ...camera(EYE, [0, 0, 0], FLOOR),
      uBall: cells.flatMap(([x], i) => [x * split, dropY + 0.32 * split * bump(t, 1.05 + i * 0.05, 0.5), 0, mix(0.86, 0.33, split)]),
      uCell: cells.flat(),
      uForm: cells.map((_, i) => go(t, 1.5 + i * 0.125, 1.9 + i * 0.125, pop) * (1 - go(t, 3.82, 4.08))),
      uHop: cells.map((_, i) => 0.24 * bump(t, 2.95 + i * 0.07, 0.36)),
      uGoo: mix(0.55, 0.002, go(t, 1.0, 1.5) * (1 - go(t, 3.9, 4.2))),
      uStretch: stretch,
      uMelt: melt,
      uPhoneP: [0, mix(0, PHONE_Y, go(t, 4.2, 5.4)), 0],
      uPhoneR: turn(-Math.PI * 2 * (1 - spin) + 0.0, 0.16 * (1 - spin), 0.2 * bump(t, 4.2, 1.5)),
      uPhoneS: mix(0.8, 0.98, go(t, 4.4, 5.8)),
      uShow: [S.painel, S.painel, 0, go(t, 5.35, 5.95)],
      uTap: [0.5, 0.5, 0, 0],
      uSlide: 0,
    },
  };
};

/** Lugar, tamanho e giro de cada objeto do dia a dia: tesoura, esmalte, relógio, moeda, conversa e sino. */
const OBJECTS: { at: V3; size: number; tilt: number }[] = [
  { at: [-2.02, 1.95, 0.9], size: 0.78, tilt: 0.35 },
  { at: [2.06, 1.35, 1.0], size: 0.66, tilt: -0.22 },
  { at: [-2.1, -0.35, 1.2], size: 0.56, tilt: 0.12 },
  { at: [2.1, -0.85, 1.1], size: 0.56, tilt: 0.1 },
  { at: [-1.95, -2.55, 1.2], size: 0.6, tilt: -0.1 },
  { at: [2.0, -2.75, 1.0], size: 0.6, tilt: 0.2 },
];

const celular = (t: number): State => {
  const back = go(t, 10.35, 11.0);
  const home = go(t, 12.95, 13.55);
  const away = back * (1 - home);
  const w = whip(t, 14, 7);
  const taps: [number, number, number][] = [[7.95, 0.9, 0.945], [8.95, 0.845, 0.54], [9.95, 0.5, 0.943]];
  const [at, x, y] = taps.find(([a]) => t >= a && t < a + 0.5) ?? [0, 0.5, 0.5];
  const ripple = at ? lin(t, at, at + 0.5) : 1;
  const press = at ? 0.03 * bump(t, at, 0.24) : 0;
  const shows: [number, number, number][] = [[0, S.painel, 0], [6.95, S.calendario, 0], [7.6, S.painel, 0], [8.15, S.quando, 1], [9.2, S.certo, 0], [10.05, S.agendado, 0]];
  const k = shows.filter(([a]) => t >= a).length - 1;
  const chat = go(t, 13.4, 13.95, pop);
  const drift = 0.05 * Math.sin(t * 1.3);
  return {
    scene: 'celular',
    blur: [w.speed, 0],
    uniforms: {
      ...camera([EYE[0] + w.shift, EYE[1], EYE[2]], [w.shift, 0, 0], FLOOR),
      uPhoneP: [-0.85 * away, PHONE_Y + 0.35 * away, -1.6 * away - press * 4],
      uPhoneR: turn(0.34 * away + 0.16 * Math.sin((t - 6) * 1.1) * go(t, 6, 7), 0.02, 0),
      uPhoneS: 0.98 - 0.1 * away,
      uShow: [k ? shows[k - 1][1] : S.painel, shows[k][1], k ? go(t, shows[k][0], shows[k][0] + 0.32) : 0, 1],
      uSlide: shows[k][2],
      uTap: [x, y, 0.12 + 0.75 * out(ripple), 1 - ripple],
      uObj: OBJECTS.flatMap(({ at: p, size }, i) => {
        const inn = go(t, 6.1 + i * 0.09, 6.75 + i * 0.09, pop);
        const gone = go(t, 7.7 + i * 0.04, 8.05 + i * 0.04);
        const f = inn * (1 - gone);
        const pos = mix3([0, PHONE_Y, -0.4], [p[0], p[1] + 0.09 * Math.sin(t * 2.4 + i * 1.7), p[2]], f);
        return [...pos, size * Math.min(1.1, f)];
      }),
      uObjR: OBJECTS.flatMap(({ tilt }, i) => turn(0.45 * Math.sin(t * 1.7 + i) + 2.2 * (1 - go(t, 6.1 + i * 0.09, 6.9 + i * 0.09, out)), 0.12, tilt)),
      uCal: [...mix3([-0.2, PHONE_Y, 0.3], [0.42, -1.3 + drift, 2.2], away), 1.12 * go(t, 10.4, 11.1, pop) * (1 - go(t, 13.05, 13.55))],
      uCalR: turn(-0.36 + 0.3 * go(t, 11, 13) - 2.6 * (1 - go(t, 10.4, 11.4, out)), 0.08, 0),
      uPage: go(t, 11.45, 12.05, (v) => v * v * (3 - 2 * v)),
      uCheck: go(t, 12.0, 12.5, pop),
      uNote: [mix(0, 0.45, chat) + 16 * go(t, 13.72, 14.1, (v) => v ** 3), mix(PHONE_Y, -0.3, chat), 2.0 * chat, 1.05 * chat],
      uNoteR: turn(-0.22 * chat, 0, 0.04),
    },
  };
};

/** A esteira anda um recado por compasso e respira na batida. */
export const beltAt = (t: number) => {
  const beat = (t - 14) / 1;
  const n = Math.floor(beat);
  return 1.85 * (n + io(clamp((beat - n) / 0.72)));
};
const esteira = (t: number): State => {
  const a = whip(t, 14, 7);
  const b = whip(t, 20, 6); // curto: a esteira ainda aparece quando a rua entra
  const orbit = go(t, 16.6, 18.2);
  const yaw = mix(-0.46, 0.4, orbit);
  const at: V3 = [mix(-1.35, 1.75, orbit) + a.shift, 0.5 - b.shift, 0];
  const far = 20;
  return {
    scene: 'esteira',
    blur: [a.speed, b.speed],
    uniforms: {
      ...camera([at[0] + Math.sin(yaw) * far * 0.93, at[1] + mix(7.2, 6.2, orbit), at[2] + Math.cos(yaw) * far * 0.93], at, -2.2, 0.225),
      uBelt: beltAt(t) + 0.9,
      uGate: 0,
    },
  };
};

const RIDE = { from: 20, to: 25.4, start: -29, end: 6 };
const road = (z: number) => 2.1 * Math.sin(z * 0.21) + 0.9 * Math.sin(z * 0.093 + 1.7);
export const STOPS = [-24, -17, -10, -3, 4];
const rideZ = (t: number) => {
  const x = lin(t, RIDE.from, RIDE.to);
  // Sai já andando e freia só no fim.
  return mix(RIDE.start, RIDE.end, x < 0.75 ? x * 1.1429 : 1 - 0.1429 * (1 - (x - 0.75) / 0.25) ** 2);
};
/** Instante em que a Bolha passa por um marco (para o painel e os sons). */
export const stopTime = (i: number) => {
  let [a, b] = [RIDE.from, RIDE.to];
  for (let n = 0; n < 24; n++) {
    const m = (a + b) / 2;
    if (rideZ(m) < STOPS[i]) a = m;
    else b = m;
  }
  return b;
};
const FROM_ABOVE: V3 = [3.2, 14.5, 13.5];
const BOLHA_Y = 1.0;
const rua = (t: number): State => {
  const w = whip(t, 20, 14);
  const z = rideZ(t);
  const slope = (road(z + 0.1) - road(z - 0.1)) / 0.2;
  const moving = 1 - go(t, 25, 25.5);
  const x = road(z);
  const at: V3 = [x, BOLHA_Y + 1.2 * moving, z - w.shift * 0.7];
  const city = 1 - go(t, 25.35, 25.95);
  return {
    scene: 'rua',
    blur: [0, w.speed * 0.6],
    uniforms: {
      ...camera([at[0] + FROM_ABOVE[0], at[1] + FROM_ABOVE[1], at[2] + FROM_ABOVE[2]], at, 0, 0.25),
      uGo: [x, BOLHA_Y + 0.12 * Math.sin(t * Math.PI * 2) * moving, z],
      uGoR: turn(0.23 + 0.35 * slope * moving, -0.3, -0.18 * slope * moving),
      uCity: city,
      uPaint: city,
      uEnd: RIDE.end + 0.4,
      uStops: STOPS,
    },
  };
};

const caixa = (t: number): State => {
  const front = go(t, 26, 27.1);
  const box = go(t, 26, 26.6);
  const hop = 0.7 * bump(t, 26.95, 0.55) + 0.25 * bump(t, 27.5, 0.36);
  const leave = go(t, 29.4, 30.1, (x) => x ** 3);
  const rise = go(t, 28.35, 29.2, out);
  const list = go(t, 29.85, 30.5);
  const at: V3 = mix3([0, BOLHA_Y, 0], [0, 1.9, 0], front);
  const eye: V3 = mix3([FROM_ABOVE[0], FROM_ABOVE[1] + BOLHA_Y, FROM_ABOVE[2]], [0, 7.4, 19], front);
  const coin = mix3([0, 0.9, 0], [0, 3.1, 0.4], rise);
  // No fim a moeda para de frente para a câmera, no meio da tela, que é onde o mosaico começa.
  const end = go(t, 31.35, 32);
  const face = Math.atan2(5.5, 19);
  return {
    scene: 'caixa',
    blur: [0, 0],
    uniforms: {
      ...camera(eye, at, 0, 0.25),
      uShade: 1 - go(t, 31.3, 31.9),
      uMorph: box,
      uBoxP: [0, mix(BOLHA_Y, 1.05, front) + hop - 9 * leave, 0],
      uBoxS: mix(1, 1.18, front),
      uBoxR: turn(mix(0.23, -0.52, front) + 0.28 * go(t, 28, 29.4) + 0.5 * bump(t, 26.95, 0.55) * 0.3, 0, 0.05 * Math.sin(t * 40) * bump(t, 27.6, 0.4)),
      uGoR: turn(0.23, -0.3, 0),
      uLid: 2.05 * go(t, 27.95, 28.6, pop),
      uCoinP: [0, mix(coin[1] + 0.35 * list, 1.9, end), mix(coin[2], 0, end)],
      uCoinS: mix(mix(0.35, 1.25, rise), 1, end) * go(t, 28.25, 28.4),
      uCoinR: turn(Math.PI * 2 * (3 * go(t, 28.3, 29.6, out) + go(t, 30.4, 32)) + 0.22 * Math.sin(t * 2) * (1 - end), -face * go(t, 28.6, 29.4), 0),
    },
  };
};

const TILES: { at: [number, number]; screen: keyof typeof S; crop: number }[] = [
  { at: [-1.27, 1.8], screen: 'painel', crop: 0.24 },
  { at: [1.27, 1.8], screen: 'calendario', crop: 0.38 },
  { at: [-1.27, -0.45], screen: 'conversa', crop: 0.58 },
  { at: [1.27, -0.45], screen: 'financeiro', crop: 0.28 },
  { at: [-1.27, -2.7], screen: 'vagas', crop: 0.36 },
  { at: [1.27, -2.7], screen: 'pagamento', crop: 0.24 },
];
const TILE = 1.07;
/** Na batida, uma peça de cada vez dá uma volta. */
const FLIPS = [33.5, 34, 34.5, 35, 34.25, 34.75];

const mosaico = (t: number, cells: Cells): State => {
  const spread = go(t, 32, 32.7, (x) => (x < 0.18 ? 0 : pop((x - 0.18) / 0.82)));
  const close = go(t, 35.75, 36.35);
  const land = go(t, 36.2, 36.75, out);
  return {
    scene: 'mosaico',
    blur: [0, 0],
    uniforms: {
      ...camera([0, 0, 20], [0, 0, 0], -99),
      uWall: -1.1,
      uShade: go(t, 32.05, 32.7) * (1 - go(t, 35.7, 36.2)),
      uTile: TILES.flatMap(({ at }, i) => {
        const away = mix3([0, 0, 0], [at[0] * 1.03, at[1], 0.12 * Math.sin(t * 1.6 + i)], spread);
        const ball = mix3(away, [cells[i][0] * 0.4, 0, 0], close);
        return [...mix3(ball, [cells[i][0], 0.25 * bump(t, 36.2 + i * 0.05, 0.45), 0], land), mix(mix(1, TILE, spread), 0.8, close)];
      }),
      uTileR: TILES.flatMap((_, i) =>
        turn(Math.PI * 2 * go(t, FLIPS[i], FLIPS[i] + 0.55) + 0.1 * Math.sin(t * 1.5 + i * 0.9) * spread * (1 - close), 0.05 * Math.cos(t * 1.2 + i) * spread * (1 - close), 0)),
      uCrop: TILES.flatMap(({ screen, crop }, i) => [crop + 0.035 * Math.sin((t - 32) * 0.9 + i), S[screen]]),
      uCell: cells.flat(),
      uForm: cells.map((_, i) => go(t, 36.5 + i * 0.09, 36.95 + i * 0.09, pop)),
      uHop: cells.map((_, i) => 0.22 * (bump(t, 38 + i * 0.07, 0.36) + bump(t, 39 + i * 0.07, 0.36))),
      uOpen: go(t, 32.05, 32.6) * (1 - go(t, 35.75, 36.2)),
      uRound: go(t, 33, 33.2),
      uGoo: 0.002 + 0.5 * bump(t, 32.02, 0.6) + 0.5 * bump(t, 35.9, 0.85),
      uCoinS: 1,
    },
  };
};

export const stateAt = (time: number, cells: Cells): State => {
  const t = clamp(time, 0, DURATION);
  const scene = CUTS.filter(([at]) => t >= at).at(-1)![1];
  switch (scene) {
    case 'marca': return marca(t, cells);
    case 'celular': return celular(t);
    case 'esteira': return esteira(t);
    case 'rua': return rua(t);
    case 'caixa': return caixa(t);
    case 'mosaico': return mosaico(t, cells);
  }
};
