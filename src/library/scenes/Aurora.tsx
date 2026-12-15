import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { TopShade, alpha, sceneFields } from './base';

export const auroraSchema = z.object({
  ...sceneFields,
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

/** Manchas de luz correndo com poeira subindo: fundo calmo para trechos sérios. */
export const Aurora: React.FC<z.infer<typeof auroraSchema> & BaseMotionProps> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = useTokens();
  const s = (frame * speed) / 30;
  const blobs = [
    { c: t.colors.primary, r: 1150, x: 0.2 + Math.sin(s * 0.9) * 0.28, y: 0.16 + Math.cos(s * 0.7) * 0.12, o: 1 },
    { c: t.colors.accent, r: 1100, x: 0.85 + Math.cos(s * 1.1) * 0.22, y: 0.3 + Math.sin(s * 0.8) * 0.16, o: 0.8 },
    { c: t.colors.primary, r: 1250, x: 0.75 + Math.sin(s * 0.6 + 2) * 0.3, y: 0.92 + Math.cos(s) * 0.1, o: 0.95 },
    { c: '#7C3AED', r: 1300, x: 0.1 + Math.cos(s * 0.8 + 1) * 0.2, y: 0.45 + Math.sin(s * 0.9) * 0.2, o: 0.85 },
  ];
  return (
    <AbsoluteFill style={{ background: t.colors.bg, overflow: 'hidden' }}>
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: b.x * width - b.r / 2,
            top: b.y * height - b.r / 2,
            width: b.r,
            height: b.r,
            background: `radial-gradient(closest-side, ${alpha(b.c, b.o)}, ${alpha(b.c, b.o * 0.35)} 50%, ${alpha(b.c, 0)})`,
          }}
        />
      ))}
      {Array.from({ length: 44 }, (_, i) => {
        const size = 4 + random(`d${i}`) * 12;
        const p = (random(`y${i}`) + s * (0.08 + random(`v${i}`) * 0.16)) % 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: random(`x${i}`) * width + Math.sin(s * 2 + i) * 30,
              top: (1.05 - p * 1.1) * height,
              width: size,
              height: size,
              borderRadius: '50%',
              background: i % 3 ? t.colors.text : t.colors.accent,
              opacity: Math.sin(p * Math.PI) * 0.7,
            }}
          />
        );
      })}
      <TopShade strength={0.2} />
    </AbsoluteFill>
  );
};
