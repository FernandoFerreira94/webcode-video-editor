import { Easing, interpolate, spring } from 'remotion';

/** Presets de mola: o "peso" das animações. Use sempre um destes para manter consistência. */
export const springs = {
  snappy: { damping: 20, stiffness: 220, mass: 0.6 },
  bouncy: { damping: 12, stiffness: 170, mass: 0.7 },
  smooth: { damping: 26, stiffness: 90, mass: 1 },
} as const;

export type SpringName = keyof typeof springs;

export const enter = (frame: number, fps: number, delay = 0, preset: SpringName = 'snappy') =>
  spring({ frame: frame - delay, fps, config: springs[preset] });

/** Progresso de saída (0 → 1) nos últimos `frames` quadros do elemento. */
export const exit = (frame: number, durationInFrames: number, frames = 8) =>
  interpolate(frame, [durationInFrames - frames, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

/** Estilo de saída dos cartões: some subindo e encolhendo de leve, em vez de só apagar. */
export const leave = (p: number) => ({ opacity: 1 - p, transform: p > 0 ? `translateY(${-28 * p}px) scale(${1 - 0.04 * p})` : undefined });

/**
 * Entra com mola, segura e solta: 0 → 1 → 0. A volta é uma curva com fim marcado, e não outra mola,
 * porque a mola ainda estaria no meio do caminho no último quadro e a imagem daria um pulo.
 */
export const hold = (frame: number, duration: number, fps: number, preset: SpringName = 'snappy', outSeconds = 0.4) =>
  spring({ frame, fps, config: springs[preset] }) * release(frame, duration, fps, outSeconds);

/** 1 durante o movimento, descendo suave até 0 exatamente no último quadro. */
export const release = (frame: number, duration: number, fps: number, seconds = 0.4) => {
  const last = Math.max(1, duration - 1);
  const out = Math.min(seconds * fps, last * 0.4);
  return interpolate(frame, [last - out, last], [1, 0], { ...clamp01, easing: Easing.inOut(Easing.cubic) });
};

/** Curva das transições: 0 → 1 no corte → 0, saindo e chegando sem tranco. */
export const bell = (p: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, p))), 1.5);

/** Sai acelerando por um lado até o corte e chega freando do outro: -1 a 1, com salto no corte. */
export const through = (p: number, power = 2) => (p < 0.5 ? -Math.pow(p * 2, power) : Math.pow((1 - p) * 2, power));

/** Parte da segunda metade em que o chicote chega; o resto é a sobra assentando. */
const LANDING = 0.7;
const OVER = 0.07;
const unit = (x: number) => Math.min(1, Math.max(0, x));
const landed = (p: number) => unit(1 - (p * 2 - 1) / LANDING);

/** Chicote: como `through`, mas passa um pouco do lugar na chegada e volta. `cover` é o tamanho a esconder com zoom, sem afundar no meio. */
export const whip = (p: number, power = 2.4) => {
  if (p < 0.5) return { t: -Math.pow(unit(p * 2), power), cover: Math.pow(unit(p * 2), power) };
  const v = unit(p * 2 - 1);
  const over = OVER * Math.pow(Math.sin(Math.PI * unit((v - 0.45) / 0.55)), 2);
  const main = Math.pow(landed(p), power);
  const rest = unit((v - 0.725) / 0.275);
  return { t: main - over, cover: Math.max(main, OVER * (1 - rest * rest * (3 - 2 * rest))) };
};

/** Velocidade do chicote, de 0 a 1 no corte: é ela que dita o desfoque, e não a posição. */
export const whipSpeed = (p: number, power = 2.4) => Math.pow(p < 0.5 ? unit(p * 2) : landed(p), power - 1);

/** Faixa que cruza a tela (0 a 1, meio no corte): arranca macio, passa rápido pelo corte e sai freando. */
export const sweep = (p: number) => {
  const x = unit(p);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, 1.7) : 1 - 0.5 * Math.pow(2 * (1 - x), 1.7);
};

export const clamp01 = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const ease = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  /** A exponencial do Remotion para em 0,999: sem este ajuste um contador até 8.420 terminava em 8.412. */
  expoOut: (x: number) => (x >= 1 ? 1 : Easing.out(Easing.exp)(x)),
};

/** Tremida curta (para impactos). Determinística: mesmo frame, mesmo resultado. */
export const shake = (frame: number, intensity = 12, decayFrames = 10) => {
  const decay = Math.max(0, 1 - frame / decayFrames);
  return {
    x: Math.sin(frame * 2.7) * intensity * decay,
    y: Math.cos(frame * 3.1) * intensity * decay,
  };
};
