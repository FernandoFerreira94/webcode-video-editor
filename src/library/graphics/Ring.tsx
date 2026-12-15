import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const ringSchema = z.object({
  value: z.number().min(0).max(100).describe('Porcentagem preenchida'),
  label: z.string().default(''),
  y: z.number().default(0.4),
  size: z.number().default(460),
});

/** Anel de porcentagem (rosca) que se completa até o valor. */
export const Ring: React.FC<z.infer<typeof ringSchema> & BaseMotionProps> = ({ value, label = '', y = 0.4, size = 460, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'bouncy');
  const v = interpolate(frame, [4, 4 + 1.1 * fps], [0, value], { ...clamp01, easing: ease.out });
  const c = 2 * Math.PI * 80;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 8) }}>
      <div style={{ position: 'absolute', left: '50%', top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${pIn})`, textAlign: 'center' }}>
        <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
          <svg width={size} height={size} viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="100" cy="100" r="80" fill={`${t.colors.bg}b3`} stroke={t.colors.surface} strokeWidth="20" />
            <circle cx="100" cy="100" r="80" fill="none" stroke={t.colors.primary} strokeWidth="20" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: t.fonts.display,
              fontSize: size * 0.3,
              color: t.colors.text,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {Math.round(v)}%
          </div>
        </div>
        {label ? <div style={{ marginTop: 16, fontFamily: t.fonts.body, fontWeight: 700, fontSize: 48, color: t.colors.text, whiteSpace: 'nowrap' }}>{label}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
