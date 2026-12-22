import { devices, type DeviceId, type Rig } from './devices';

/** Tudo aqui é função pura do tempo: o mesmo quadro dá sempre a mesma pose, em qualquer ordem. */

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const smooth = (v: number) => {
  const x = clamp(v);
  return x * x * x * (x * (6 * x - 15) + 10);
};
/** Sobe de `a` ao topo em `m` e volta a zero em `b`, sem quina. */
export const hump = (p: number, a: number, m: number, b: number) => smooth((p - a) / (m - a)) * (1 - smooth((p - m) / (b - m)));

const DAMPING = 0.76;
const STIFFNESS = 7.4;
const step = (x: number) => {
  const w = STIFFNESS * Math.sqrt(1 - DAMPING * DAMPING);
  return 1 - Math.exp(-DAMPING * STIFFNESS * x) * (Math.cos(w * x) + ((DAMPING * STIFFNESS) / w) * Math.sin(w * x));
};

/** Mola com começo e fim marcados: sai do zero parada, passa um pouco do ponto e assenta em 1 exatamente em `b`. */
export const springTo = (p: number, a: number, b: number) => {
  const x = (p - a) / (b - a);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // O expoente segura a largada; a correção no fim tira o resto minúsculo que a mola deixaria.
  return step(Math.pow(x, 1.3)) + (1 - step(1)) * x;
};

/** Janela de cada grupo de peças, em fração do morph. Quem nasce entra depois; quem some vai embora antes. */
type Window = readonly [number, number];
const WINDOWS = {
  width: { grow: [0.12, 0.86], shrink: [0.14, 0.9] },
  height: { grow: [0.2, 0.94], shrink: [0.1, 0.84] },
  skin: { grow: [0.1, 0.8], shrink: [0.1, 0.8] },
  base: { grow: [0.16, 0.94], shrink: [0.06, 0.78] },
  fold: { grow: [0.1, 0.88], shrink: [0.14, 0.86] },
  keys: { grow: [0.42, 1], shrink: [0, 0.34] },
  pose: { grow: [0.08, 0.96], shrink: [0.08, 0.96] },
} satisfies Record<string, { grow: Window; shrink: Window }>;

const GROUP: Record<keyof Rig, keyof typeof WINDOWS> = {
  panelW: 'width', panelH: 'height', panelD: 'skin', panelR: 'skin', panelBevel: 'skin', tilt: 'fold', footY: 'fold', footZ: 'fold',
  bezelTop: 'skin', bezelBottom: 'skin', bezelSide: 'skin', screenR: 'skin', camY: 'height', camR: 'skin', island: 'skin',
  buttonY: 'skin', buttonLen: 'skin', buttonOut: 'skin', buttonD: 'skin',
  baseW: 'width', baseL: 'base', baseD: 'base', baseR: 'base', baseAngle: 'fold', baseY: 'fold', baseZ: 'fold', baseCurl: 'fold',
  neckW: 'width', neckD: 'base', neckR: 'base', neckY0: 'base', neckZ0: 'base', neckY1: 'base', neckZ1: 'base', neckCurl: 'fold',
  rubber: 'skin', keys: 'keys', focusY: 'pose', pitch: 'pose', zoom: 'pose', swing: 'pose', float: 'pose',
};

/** Medidas que não podem ficar negativas quando a mola passa do ponto. */
const POSITIVE: (keyof Rig)[] = ['panelD', 'panelR', 'panelBevel', 'screenR', 'camR', 'island', 'buttonLen', 'buttonD', 'baseW', 'baseL', 'baseD', 'baseR', 'neckW', 'neckD', 'neckR', 'rubber', 'keys'];

/** O aparelho no ponto `p` (0 a 1) do caminho entre dois outros. Em 0 e em 1 é exatamente um deles. */
export const rigAt = (from: DeviceId, to: DeviceId, p: number): Rig => {
  const [a, b] = [devices[from], devices[to]];
  const rig = {} as Rig;
  for (const key of Object.keys(a) as (keyof Rig)[]) {
    const size = GROUP[key] === 'fold' ? 'baseL' : GROUP[key] === 'base' ? 'baseL' : key;
    const w = WINDOWS[GROUP[key]][b[size] >= a[size] ? 'grow' : 'shrink'];
    rig[key] = lerp(a[key], b[key], springTo(p, w[0], w[1]));
  }
  // No meio do caminho o corpo amolece: engorda e arredonda, como massa, antes de firmar na forma nova.
  const soft = from === to ? 0 : hump(p, 0.06, 0.3, 0.72);
  rig.panelD += 0.1 * soft;
  rig.panelR += 0.16 * soft;
  rig.panelBevel += 0.06 * soft;
  rig.baseD += 0.05 * soft;
  // Meio passo atrás no giro mais largo, para a quina não encostar na borda da tela.
  rig.zoom -= 0.09 * soft;
  for (const key of POSITIVE) rig[key] = Math.max(0, rig[key]);
  return rig;
};

export type Leg = { from: DeviceId; to: DeviceId; start: number; seconds: number };

/** Liga os objetos em sequência. Um trecho nunca começa antes de o anterior acabar, senão o objeto pularia de forma. */
export const legsOf = (ids: DeviceId[], starts: number[], seconds: number): Leg[] => {
  const legs: Leg[] = [];
  for (let i = 0; i + 1 < ids.length; i++) {
    const free = i ? legs[i - 1].start + seconds : 0;
    legs.push({ from: ids[i], to: ids[i + 1], start: Math.max(starts[i], free), seconds });
  }
  return legs;
};

/** Trecho do caminho em que o tempo `t` está. A volta é outra ida, com os objetos trocados. */
export const legAt = (legs: Leg[], t: number): { leg: Leg; index: number; p: number } => {
  let index = 0;
  while (index + 1 < legs.length && t >= legs[index + 1].start) index++;
  const leg = legs[index];
  return { leg, index, p: clamp((t - leg.start) / leg.seconds) };
};

export type Pose = {
  rig: Rig;
  /** Trecho em andamento e quanto dele já passou. */
  leg: Leg;
  p: number;
  yaw: number;
  /** Torção em torno do eixo vertical, em radianos por unidade de altura. */
  twist: number;
  /** Esticada vertical com o volume mantido: 1 = normal. */
  stretch: number;
  hop: number;
  roll: number;
  /** 0 parado, 1 no trecho rápido: decide quantas amostras o borrão de movimento usa. */
  energy: number;
};

export type PoseOptions = { legs: Leg[]; turn: number; turns: number };

export const poseAt = ({ legs, turn, turns }: PoseOptions, t: number): Pose => {
  const { leg, index, p } = legAt(legs, t);
  const rig = rigAt(leg.from, leg.to, p);
  const side = index % 2 ? 1 : -1;
  const turning = springTo(p, 0.08, 0.96);
  // Antecipação: recua, agacha e gira um pouco para o lado contrário antes de ir.
  const windUp = hump(p, 0, 0.13, 0.32);
  const rush = hump(p, 0.12, 0.34, 0.68);
  // Aparelho apoiado é largo: afasta já no recuo, senão a quina sai do quadro.
  rig.zoom -= 0.08 * windUp * (1 - rig.float);
  return {
    rig,
    leg,
    p,
    yaw: side * turn * rig.swing * (1 - 2 * turning) + side * (0.03 + 0.13 * rig.float) * windUp - side * turns * Math.PI * 2 * turning + 0.085 * Math.sin(t * 0.9),
    twist: -side * 0.2 * rush + side * 0.05 * windUp,
    stretch: 1 - 0.07 * windUp + 0.1 * rush - 0.025 * hump(p, 0.62, 0.74, 0.95),
    hop: -0.1 * windUp * rig.float + 0.12 * rush + 0.05 * rig.float * Math.sin(t * 1.7),
    // O balanço parado é pequeno, mas sem ele o objeto parece foto entre uma troca e outra.
    roll: side * 0.05 * windUp - side * 0.09 * rush + 0.014 * Math.sin(t * 1.15) * rig.float,
    energy: p > 0 && p < 1 ? 1 - smooth((p - 0.7) / 0.3) : 0,
  };
};
