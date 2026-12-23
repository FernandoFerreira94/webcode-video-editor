/** Contas dos cartões e da câmera contínua, sem React: dependem só dos números que recebem. */

export const formatNumber = (n: number, decimals: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Linha do gráfico de alta (ou queda), de 0 a 1 nos dois eixos, com ondulação fixa para não parecer régua. */
export const trendPoints = (down: boolean, count = 40): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const x = i / (count - 1);
    const rise = 0.12 + 0.8 * x * x * (3 - 2 * x) + 0.07 * Math.sin(x * 11) * (1 - x * 0.6);
    return [x, down ? 1.04 - rise : rise];
  });

export type Route = 'lado' | 'descer' | 'mergulho';
export type Pose = { x: number; y: number; z: number; ry: number; rz: number };

/** Lugar de cada parada no mundo, em px. O giro alterna para a câmera chegar sempre por um ângulo novo. */
export const stopPose = (route: Route, i: number): Pose => {
  const odd = i % 2 === 1;
  if (route === 'descer') return { x: odd ? 240 : -40, y: i * 1750, z: odd ? -200 : 0, ry: odd ? 12 : -9, rz: odd ? -1.5 : 1.5 };
  if (route === 'mergulho') return { x: odd ? 420 : -120, y: odd ? 260 : 0, z: -i * 1900, ry: odd ? -10 : 8, rz: 0 };
  return { x: i * 1350, y: odd ? 300 : 0, z: odd ? -250 : 0, ry: odd ? -14 : 10, rz: odd ? 1.5 : -1.5 };
};

/**
 * Segundo em que a câmera termina de chegar em cada parada. `at` 0 divide o tempo por igual.
 * Uma parada nunca começa antes de a viagem anterior acabar.
 */
export const arrivals = (ats: number[], seconds: number, travel: number): number[] => {
  const out: number[] = [];
  ats.forEach((at, i) => {
    if (i === 0) return out.push(0);
    const wanted = at > 0 ? at : (i * seconds) / ats.length + travel / 2;
    return out.push(Math.max(out[i - 1] + travel, wanted));
  });
  return out;
};

const smoother = (x: number) => x * x * x * (x * (6 * x - 15) + 10);

/** Onde a câmera está: 1.5 = no meio do caminho entre a segunda e a terceira parada. */
export const cameraAt = (t: number, arrive: number[], travel: number): number => {
  for (let i = arrive.length - 1; i > 0; i--) {
    const p = (t - (arrive[i] - travel)) / travel;
    if (p >= 1) return i;
    if (p > 0) return i - 1 + smoother(p);
  }
  return 0;
};

export const poseBetween = (route: Route, s: number): Pose => {
  const i = Math.floor(s);
  const k = s - i;
  const a = stopPose(route, i);
  if (k === 0) return a;
  const b = stopPose(route, i + 1);
  const mix = (key: keyof Pose) => a[key] + (b[key] - a[key]) * k;
  return { x: mix('x'), y: mix('y'), z: mix('z'), ry: mix('ry'), rz: mix('rz') };
};
