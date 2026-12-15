import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { TopShade, alpha, sceneFields } from './base';

export const codeSchema = z.object({
  ...sceneFields,
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const LINE_H = 46;
const LINES = 60;
const COLS = [
  { left: -60, v: 5.2, size: 1 },
  { left: 400, v: 8.5, size: 1.15 },
  { left: 860, v: 4, size: 0.9 },
];

/** Paredes de código correndo em profundidade, com uma varredura de luz. Para falar de programação e IA. */
export const Code: React.FC<z.infer<typeof codeSchema> & BaseMotionProps> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = useTokens();
  const open = enter(frame, fps, 0, 'smooth');
  const palette = [t.colors.primary, t.colors.accent, '#7DD3FC', '#C4B5FD', t.colors.text];
  const scan = ((frame * speed) / 48) % 1;
  return (
    <AbsoluteFill style={{ background: t.colors.bg, overflow: 'hidden', perspective: 1400 }}>
      <AbsoluteFill style={{ transform: `rotateX(16deg) rotateZ(-7deg) scale(${interpolate(open, [0, 1], [1.9, 1.3])})` }}>
        {COLS.map((col, c) => {
          const y = (frame * col.v * speed) % (LINES * LINE_H);
          return (
            <div key={c} style={{ position: 'absolute', left: col.left, top: -y, transform: `scale(${col.size})`, transformOrigin: '0 0' }}>
              {Array.from({ length: LINES * 2 }, (_, n) => {
                const i = n % LINES; // a segunda metade repete a primeira, para correr sem emenda
                if (random(`${c}e${i}`) < 0.12) return <div key={n} style={{ height: LINE_H }} />;
                return (
                  <div key={n} style={{ height: LINE_H, display: 'flex', gap: 14, paddingLeft: Math.floor(random(`${c}i${i}`) * 4) * 34 }}>
                    {Array.from({ length: 2 + Math.floor(random(`${c}n${i}`) * 3) }, (_, k) => (
                      <div
                        key={k}
                        style={{
                          width: 34 + random(`${c}w${i}${k}`) * 120,
                          height: 18,
                          borderRadius: 9,
                          background: palette[Math.floor(random(`${c}c${i}${k}`) * palette.length)],
                          opacity: 0.8,
                        }}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: interpolate(scan, [0, 1], [-500, height + 100]),
          height: 420,
          background: `linear-gradient(180deg, transparent, ${alpha(t.colors.primary, 0.5)} 92%, ${t.colors.accent} 99%, transparent)`,
        }}
      />
      <TopShade strength={0.85} />
    </AbsoluteFill>
  );
};
