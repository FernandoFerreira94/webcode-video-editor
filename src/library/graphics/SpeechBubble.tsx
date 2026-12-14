import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const speechBubbleSchema = z.object({
  text: z.string(),
  x: z.number().default(0.5),
  y: z.number().default(0.2),
  tail: z.enum(['left', 'right', 'none']).default('left').describe('De que lado sai o bico do balão'),
  variant: z.enum(['fala', 'pensamento', 'grito']).default('fala'),
});

const INK = '#111111';

/** Balão de fala, pensamento ou grito, que salta a partir do bico. */
export const SpeechBubble: React.FC<z.infer<typeof speechBubbleSchema> & BaseMotionProps> = ({ text, x = 0.5, y = 0.2, tail = 'left', variant = 'fala', durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const p = enter(frame, fps, 0, 'bouncy') * (1 - exit(frame, durationInFrames, 6));
  const shout = variant === 'grito';
  const bg = shout ? t.colors.accent : '#FFFFFF';
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: 'max-content',
          maxWidth: '78%',
          transform: `translate(-50%,-50%) scale(${p}) rotate(${shout ? Math.sin(frame / 2) * 1.5 : 0}deg)`,
          transformOrigin: tail === 'right' ? '80% 100%' : '20% 100%',
        }}
      >
        <div
          style={{
            padding: '30px 44px',
            background: bg,
            color: INK,
            fontFamily: shout ? t.fonts.display : t.fonts.body,
            fontWeight: 800,
            fontSize: shout ? 84 : 56,
            lineHeight: 1.15,
            textAlign: 'center',
            borderRadius: variant === 'pensamento' ? 90 : shout ? 14 : 44,
            border: `6px solid ${INK}`,
            boxShadow: '10px 12px 0 rgba(0,0,0,0.35)',
          }}
        >
          {text}
        </div>
        {tail === 'none' ? null : variant === 'pensamento' ? (
          [34, 20].map((d, i) => (
            <div key={d} style={{ position: 'absolute', [tail]: 70 - i * 34, bottom: -40 - i * 30, width: d, height: d, borderRadius: '50%', background: bg, border: `6px solid ${INK}` }} />
          ))
        ) : (
          <svg width="80" height="64" viewBox="0 0 80 64" style={{ position: 'absolute', [tail]: 70, bottom: -52, overflow: 'visible', transform: tail === 'right' ? 'scaleX(-1)' : undefined }}>
            <path d="M8 0 L0 60 L64 0" fill={bg} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
            <rect x="10" y="-8" width="51" height="11" fill={bg} />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
};
