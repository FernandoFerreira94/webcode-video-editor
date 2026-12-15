import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { TopShade, alpha, sceneFields } from './base';

export const raysSchema = z.object({
  ...sceneFields,
  color: z.enum(['primary', 'accent']).default('primary'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

/** Raios girando com retícula de impressão: energia de abertura. */
export const Rays: React.FC<z.infer<typeof raysSchema> & BaseMotionProps> = ({ color = 'primary', speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const open = enter(frame, fps, 0, 'smooth');
  // Gira rápido ao entrar e desacelera até a velocidade de cruzeiro.
  const angle = frame * 0.55 * speed + interpolate(open, [0, 1], [-70, 0]);
  return (
    <AbsoluteFill style={{ background: t.colors[color], overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 2600,
          height: 2600,
          background: 'repeating-conic-gradient(rgba(0,0,0,0.30) 0deg 9deg, transparent 9deg 18deg)',
          transform: `translate(-50%,-50%) rotate(${angle}deg) scale(${interpolate(open, [0, 1], [1.6, 1])})`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(0,0,0,0.55) 32%, transparent 34%)',
          backgroundSize: '26px 26px',
          backgroundPosition: `${frame * 1.2 * speed}px ${frame * 1.2 * speed}px`,
          maskImage: 'linear-gradient(0deg, #000 0%, transparent 45%)',
        }}
      />
      {[0, 1, 2].map((i) => {
        const p = ((frame * speed) / 54 + i / 3) % 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 2300 * p,
              height: 2300 * p,
              borderRadius: '50%',
              border: `${26 * (1 - p)}px solid ${alpha(t.colors.accent, 0.75 * (1 - p))}`,
              transform: 'translate(-50%,-50%)',
            }}
          />
        );
      })}
      <TopShade strength={0.6} />
    </AbsoluteFill>
  );
};
