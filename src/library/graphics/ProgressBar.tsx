import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const progressBarSchema = z.object({
  label: z.string().default(''),
  value: z.number().min(0).max(100).describe('Até onde enche, 0 a 100'),
  from: z.number().min(0).max(100).default(0),
  suffix: z.string().default('%'),
  y: z.number().default(0.45),
  fillSeconds: z.number().default(1.2),
});

/** Barra de progresso que enche até o valor, com o número acompanhando. */
export const ProgressBar: React.FC<z.infer<typeof progressBarSchema> & BaseMotionProps> = ({ label = '', value, from = 0, suffix = '%', y = 0.45, fillSeconds = 1.2, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'snappy');
  const v = interpolate(frame, [6, 6 + fillSeconds * fps], [from, value], { ...clamp01, easing: ease.out });
  return (
    <AbsoluteFill style={{ opacity: pIn * (1 - exit(frame, durationInFrames, 8)) }}>
      <div style={{ position: 'absolute', left: '9%', right: '9%', top: `${y * 100}%`, transform: `translateY(${(1 - pIn) * 30}px)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: t.fonts.body, color: t.colors.text, marginBottom: 18, textShadow: '0 4px 14px rgba(0,0,0,0.6)' }}>
          <span style={{ fontWeight: 700, fontSize: 46 }}>{label}</span>
          <span style={{ fontFamily: t.fonts.display, fontSize: 84, color: t.colors.accent, fontVariantNumeric: 'tabular-nums' }}>
            {Math.round(v)}
            {suffix}
          </span>
        </div>
        <div style={{ height: 44, borderRadius: 999, background: t.colors.surface, overflow: 'hidden', boxShadow: `inset 0 0 0 3px ${t.colors.bg}` }}>
          <div style={{ width: `${v}%`, height: '100%', borderRadius: 999, background: `linear-gradient(90deg, ${t.colors.primary}, ${t.colors.accent})` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
