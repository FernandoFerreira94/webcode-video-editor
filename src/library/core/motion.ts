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

export const clamp01 = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const ease = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  expoOut: Easing.out(Easing.exp),
};

/** Tremida curta (para impactos). Determinística: mesmo frame, mesmo resultado. */
export const shake = (frame: number, intensity = 12, decayFrames = 10) => {
  const decay = Math.max(0, 1 - frame / decayFrames);
  return {
    x: Math.sin(frame * 2.7) * intensity * decay,
    y: Math.cos(frame * 3.1) * intensity * decay,
  };
};
