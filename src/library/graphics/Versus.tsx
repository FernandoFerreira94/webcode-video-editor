import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const versusSchema = z.object({
  left: z.string(),
  right: z.string(),
  leftSub: z.string().default(''),
  rightSub: z.string().default(''),
  winner: z.enum(['none', 'left', 'right']).default('none').describe('Lado que ganha destaque no fim'),
});

/** Confronto: dois lados entram se chocando com um "VS" no meio; um deles pode vencer. */
export const Versus: React.FC<z.infer<typeof versusSchema> & BaseMotionProps> = ({ left, right, leftSub = '', rightSub = '', winner = 'none', durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const p = enter(frame, fps, 0, 'snappy');
  const vs = enter(frame, fps, 7, 'bouncy');
  const win = winner === 'none' ? 0 : enter(frame, fps, Math.min(durationInFrames * 0.55, 1.1 * fps), 'bouncy');
  const side = (which: 'left' | 'right', title: string, sub: string, color: string) => {
    const lost = winner !== 'none' && winner !== which;
    return (
      <div
        style={{
          position: 'absolute',
          top: '24%',
          height: '34%',
          width: '47%',
          [which]: '2%',
          background: color,
          borderRadius: t.radius,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 24,
          transform: `translateX(${(which === 'left' ? -1 : 1) * (1 - p) * 600}px) scale(${1 + (lost ? -0.1 : winner === which ? 0.06 : 0) * win})`,
          opacity: 1 - (lost ? 0.55 * win : 0),
        }}
      >
        <div style={{ fontFamily: t.fonts.display, fontSize: 96, lineHeight: 1, color: t.colors.text }}>{title}</div>
        {sub ? <div style={{ fontFamily: t.fonts.body, fontWeight: 600, fontSize: 38, color: t.colors.text, opacity: 0.85, marginTop: 10 }}>{sub}</div> : null}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 8) }}>
      {side('left', left, leftSub, t.colors.surface)}
      {side('right', right, rightSub, t.colors.primary)}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '41%',
          width: 170,
          height: 170,
          borderRadius: '50%',
          background: t.colors.accent,
          color: '#111',
          fontFamily: t.fonts.display,
          fontSize: 86,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translate(-50%,-50%) scale(${vs}) rotate(${(1 - vs) * -90}deg)`,
          boxShadow: `0 0 0 10px ${t.colors.bg}`,
        }}
      >
        VS
      </div>
    </AbsoluteFill>
  );
};
