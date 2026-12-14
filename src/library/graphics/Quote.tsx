import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const quoteSchema = z.object({
  text: z.string(),
  author: z.string().default(''),
  y: z.number().default(0.34),
});

/** Citação: aspas grandes na cor da marca, frase em serifa e autor embaixo. */
export const Quote: React.FC<z.infer<typeof quoteSchema> & BaseMotionProps> = ({ text, author = '', y = 0.34, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const mark = enter(frame, fps, 0, 'bouncy');
  const p = enter(frame, fps, 5, 'smooth');
  const a = enter(frame, fps, 16, 'smooth');
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 10) }}>
      <div
        style={{
          position: 'absolute',
          left: '9%',
          right: '9%',
          top: `${y * 100}%`,
          padding: '40px 46px 44px',
          borderRadius: t.radius,
          background: `${t.colors.bg}d9`,
          borderLeft: `12px solid ${t.colors.primary}`,
        }}
      >
        <div style={{ fontFamily: t.fonts.serif, fontSize: 260, lineHeight: 0.6, height: 110, color: t.colors.primary, transform: `scale(${mark})`, transformOrigin: '0 0' }}>“</div>
        <div style={{ fontFamily: t.fonts.serif, fontStyle: 'italic', fontSize: 70, lineHeight: 1.18, color: t.colors.text, opacity: p, transform: `translateY(${(1 - p) * 26}px)` }}>{text}</div>
        {author ? <div style={{ marginTop: 26, fontFamily: t.fonts.body, fontWeight: 700, fontSize: 38, color: t.colors.accent, opacity: a }}>— {author}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
