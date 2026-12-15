import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { TopShade, alpha, sceneFields } from './base';

export const tunnelSchema = z.object({
  ...sceneFields,
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const RINGS = 11;
const STREAKS = 46;

/** Túnel de molduras vindo na direção da tela: sensação de entrar na ferramenta. */
export const Tunnel: React.FC<z.infer<typeof tunnelSchema> & BaseMotionProps> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  // Arranque: percorre mais túnel no primeiro meio segundo.
  const travel = (frame / 26) * speed + enter(frame, fps, 0, 'smooth') * 2.2;
  const cx = width / 2 + Math.sin(frame / 34) * 50;
  const cy = height * 0.36 + Math.cos(frame / 41) * 40;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 36%, ${alpha(t.colors.primary, 0.55)} 0%, ${t.colors.bg} 46%)`, overflow: 'hidden' }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {Array.from({ length: RINGS }, (_, i) => {
          const depth = (((i + travel) % RINGS) + RINGS) % RINGS;
          const s = 0.035 * Math.pow(1.48, depth);
          const w = width * s * 1.15;
          const h = height * s * 0.85;
          return (
            <rect
              key={i}
              x={cx - w / 2}
              y={cy - h / 2}
              width={w}
              height={h}
              rx={w * 0.09}
              fill="none"
              stroke={i % 3 === 0 ? t.colors.accent : t.colors.primary}
              strokeWidth={Math.max(1.5, 13 * s)}
              opacity={interpolate(depth, [0, 2.5, RINGS - 1.5, RINGS], [0, 0.9, 0.9, 0])}
              transform={`rotate(${(depth - 4) * 2.4 + Math.sin(frame / 50) * 6} ${cx} ${cy})`}
            />
          );
        })}
        {Array.from({ length: STREAKS }, (_, i) => {
          const a = random(`a${i}`) * Math.PI * 2;
          const p = (random(`p${i}`) + travel * (0.16 + random(`v${i}`) * 0.2)) % 1;
          const r0 = Math.pow(p, 2.4) * 1500 + 60;
          const len = 20 + p * p * 230;
          return (
            <line
              key={`s${i}`}
              x1={cx + Math.cos(a) * r0}
              y1={cy + Math.sin(a) * r0}
              x2={cx + Math.cos(a) * (r0 + len)}
              y2={cy + Math.sin(a) * (r0 + len)}
              stroke={i % 4 === 0 ? t.colors.accent : t.colors.text}
              strokeWidth={1.5 + p * 4}
              strokeLinecap="round"
              opacity={Math.min(1, p * 2) * 0.75}
            />
          );
        })}
      </svg>
      <TopShade strength={0.55} />
    </AbsoluteFill>
  );
};
