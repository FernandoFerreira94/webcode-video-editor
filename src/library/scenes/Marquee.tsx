import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { alpha, sceneFields } from './base';

export const marqueeSchema = z.object({
  ...sceneFields,
  words: z.array(z.string()).min(1).describe('Palavras que correm no letreiro, uma por faixa, em rodízio'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const ROWS = 9;
const ROW_H = 250;

/** Parede de palavras gigantes correndo em sentidos opostos. O texto já é o cenário: não ponha título por cima. */
export const Marquee: React.FC<z.infer<typeof marqueeSchema> & BaseMotionProps> = ({ words, speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  return (
    <AbsoluteFill style={{ background: t.colors.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -500, right: -500, top: -120, transform: 'rotate(-7deg)' }}>
        {Array.from({ length: ROWS }, (_, i) => {
          const dir = i % 2 ? 1 : -1;
          const solid = i % 3 === 1;
          const come = enter(frame, fps, i * 1.5, 'smooth');
          const x = dir * (frame * 7 * speed + interpolate(come, [0, 1], [-900, 0]));
          return (
            <div
              key={i}
              style={{
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
                background: solid ? t.colors.primary : undefined,
                fontFamily: t.fonts.display,
                fontSize: 220,
                lineHeight: 1,
                textTransform: 'uppercase',
                color: solid ? t.colors.bg : 'transparent',
                WebkitTextStroke: solid ? undefined : `4px ${alpha(t.colors.text, 0.45)}`,
              }}
            >
              <span style={{ transform: `translateX(${x - 1200}px)`, display: 'inline-block' }}>{`${words[i % words.length]} • `.repeat(14)}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
