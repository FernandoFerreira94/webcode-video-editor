import React, { useId } from 'react';
import { interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp01 } from '../core/motion';
import { BUBBLY as C } from './colors';

/** Bolha de sabão: película furta-cor, miolo quase transparente e dois reflexos. */
export const SoapBubble: React.FC<{ size: number; spin?: number; style?: React.CSSProperties }> = ({ size, spin = 0, style }) => {
  const id = useId();
  return (
    <svg viewBox="-60 -60 120 120" width={size} height={size} style={{ display: 'block', overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1" gradientTransform={`rotate(${spin} .5 .5)`}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor={C.pink} />
          <stop offset="0.7" stopColor={C.lilac} />
          <stop offset="1" stopColor={C.violet} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.85" stopColor={C.lilac} stopOpacity="0.28" />
          <stop offset="1" stopColor={C.pink} stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <circle r={55} fill={`url(#${id}g)`} stroke={`url(#${id}f)`} strokeWidth={3.5} />
      <ellipse cx={-25} cy={-29} rx={13} ry={5.5} transform="rotate(-42 -25 -29)" fill="#fff" opacity={0.9} />
      <path d="M24 38A45 45 0 0 0 42 16" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    </svg>
  );
};

/** Bolhas subindo sem parar, com tamanhos e velocidades diferentes. Determinístico: a semente decide tudo. */
export const BubbleField: React.FC<{ count: number; seed: string; min?: number; max?: number; speed?: number; opacity?: number }> = ({
  count,
  seed,
  min = 30,
  max = 170,
  speed = 1,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = (frame / fps) * speed;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const r = (k: string) => random(`${seed}-${k}-${i}`);
        const size = min + (max - min) * r('size') ** 2;
        const travel = height + size * 2;
        // As menores ficam ao fundo: sobem mais devagar.
        const y = height + size - ((r('y') * travel + s * (90 + size * 1.1)) % travel);
        const x = r('x') * width + Math.sin(s * (0.8 + r('w')) + i) * (14 + size * 0.15);
        return (
          <SoapBubble
            key={i}
            size={size}
            spin={s * 50 + i * 40}
            style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, opacity: opacity * (0.45 + r('o') * 0.55) }}
          />
        );
      })}
    </>
  );
};

/** Estouro de bolha: anel que abre e gotas que voam e caem. `p` vai de 0 a 1. Desenha em volta do ponto onde está. */
export const Burst: React.FC<{ p: number; radius: number; drops?: number; seed?: string }> = ({ p, radius, drops = 18, seed = 'estouro' }) => {
  if (p <= 0 || p >= 1) return null;
  const out = 1 - (1 - p) ** 3;
  const fade = interpolate(p, [0.45, 1], [1, 0], clamp01);
  const palette = [C.primary, C.pink, C.lilac, '#FFFFFF', C.rose];
  return (
    <svg width={2} height={2} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <circle r={radius * (1 + out * 0.55)} fill="none" stroke={C.lilac} strokeWidth={14 * (1 - out)} opacity={fade} />
      <circle r={radius * (1 + out * 0.2)} fill="none" stroke={C.pink} strokeWidth={7 * (1 - out)} opacity={fade} />
      {Array.from({ length: drops }, (_, i) => {
        const a = ((i + random(`${seed}-a${i}`) * 0.7) / drops) * Math.PI * 2;
        const far = radius * (1 + out * (0.5 + random(`${seed}-d${i}`) * 0.95));
        return (
          <circle
            key={i}
            cx={Math.cos(a) * far}
            cy={Math.sin(a) * far + p * p * radius * 0.5}
            r={(5 + random(`${seed}-r${i}`) * 13) * (1 - p * 0.6)}
            fill={palette[i % palette.length]}
            opacity={fade}
          />
        );
      })}
    </svg>
  );
};
