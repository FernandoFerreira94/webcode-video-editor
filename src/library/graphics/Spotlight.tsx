import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const spotlightSchema = z.object({
  x: z.number().default(0.5).describe('Centro do foco, 0 a 1'),
  y: z.number().default(0.36),
  radius: z.number().default(0.3).describe('Raio em relação à largura'),
  darkness: z.number().min(0).max(1).default(0.78),
  ring: z.boolean().default(true).describe('Anel na cor da marca em volta do foco'),
});

/** Holofote: escurece tudo menos um círculo, para apontar um detalhe da imagem. */
export const Spotlight: React.FC<z.infer<typeof spotlightSchema> & BaseMotionProps> = ({ x = 0.5, y = 0.36, radius = 0.3, darkness = 0.78, ring = true, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = useTokens();
  const p = enter(frame, fps, 0, 'smooth') * (1 - exit(frame, durationInFrames, 8));
  // Começa aberto e fecha no alvo: o olho acompanha o círculo até o detalhe.
  const r = width * radius * interpolate(p, [0, 1], [2.6, 1]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle ${r}px at ${x * 100}% ${y * 100}%, transparent 96%, rgba(0,0,0,${darkness * p}) 100%)` }} />
      {ring ? (
        <div
          style={{
            position: 'absolute',
            left: `${x * 100}%`,
            top: `${y * 100}%`,
            width: r * 2,
            height: r * 2,
            transform: 'translate(-50%,-50%)',
            borderRadius: '50%',
            border: `6px solid ${t.colors.accent}`,
            opacity: p,
            boxShadow: `0 0 40px ${t.colors.accent}88`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
