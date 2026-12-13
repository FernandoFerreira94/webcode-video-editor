import { Easing, interpolate, spring } from 'remotion';

/** Presets de mola: o "peso" das animações. Use sempre um destes para manter consistência. */
export const springs = {
  snappy: { damping: 20, stiffness: 220, mass: 0.6 },
  bouncy: { damping: 9, stiffness: 160, mass: 0.7 },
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
