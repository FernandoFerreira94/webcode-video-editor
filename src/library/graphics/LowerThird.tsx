import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const lowerThirdSchema = z.object({
  name: z.string().describe('Nome da pessoa ou título'),
  role: z.string().default('').describe('Cargo, @ ou complemento'),
  side: z.enum(['left', 'right']).default('left'),
  y: z.number().default(0.72).describe('Altura na tela, 0 a 1'),
});

/** Tarja de identificação: nome e cargo entram de lado com um filete na cor da marca. */
export const LowerThird: React.FC<z.infer<typeof lowerThirdSchema> & BaseMotionProps> = ({ name, role = '', side = 'left', y = 0.72, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'snappy');
  const pRole = enter(frame, fps, 6, 'snappy');
  const pOut = exit(frame, durationInFrames, 8);
  const dir = side === 'left' ? -1 : 1;
  return (
    <AbsoluteFill style={{ opacity: 1 - pOut }}>
      <div
        style={{
          position: 'absolute',
          top: `${y * 100}%`,
          [side]: 60,
          display: 'flex',
          flexDirection: side === 'left' ? 'row' : 'row-reverse',
          transform: `translateX(${dir * (1 - pIn) * 500}px)`,
          opacity: pIn,
        }}
      >
        <div style={{ width: 14, background: t.colors.primary, borderRadius: 8 }} />
        <div style={{ padding: '18px 34px', background: t.colors.surface, borderRadius: t.radius / 2, margin: '0 12px', textAlign: side }}>
          <div style={{ fontFamily: t.fonts.body, fontWeight: 900, fontSize: 60, color: t.colors.text, lineHeight: 1.1 }}>{name}</div>
          {role ? (
            <div style={{ fontFamily: t.fonts.body, fontWeight: 600, fontSize: 38, color: t.colors.accent, opacity: pRole, transform: `translateY(${(1 - pRole) * 14}px)` }}>
              {role}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
