import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const listRevealSchema = z.object({
  title: z.string().default(''),
  items: z.array(z.string()).min(1).max(6),
  variant: z.enum(['check', 'error', 'number']).default('check'),
  stagger: z.number().default(0.35).describe('Segundos entre cada item'),
});

/** Lista que aparece item a item (checklist, erros, passos). */
export const ListReveal: React.FC<z.infer<typeof listRevealSchema> & BaseMotionProps> = ({
  title = '',
  items,
  variant = 'check',
  stagger = 0.35,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pOut = exit(frame, durationInFrames, 8);
  const badgeColor = variant === 'error' ? '#EF4444' : variant === 'check' ? '#22C55E' : t.colors.primary;

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', ...leave(pOut) }}>
      <div style={{ width: '82%' }}>
        {title ? (
          <div
            style={{
              fontFamily: t.fonts.body,
              fontWeight: 900,
              fontSize: 64,
              color: t.colors.text,
              marginBottom: 32,
              opacity: enter(frame, fps),
              transform: `translateY(${interpolate(enter(frame, fps), [0, 1], [24, 0])}px)`,
            }}
          >
            {title}
          </div>
        ) : null}
        {items.map((item, i) => {
          const p = enter(frame, fps, 6 + i * stagger * fps, 'snappy');
          // O selo estala depois que a linha chega: é ele que marca o item como feito.
          const badge = enter(frame, fps, 6 + i * stagger * fps + 0.13 * fps, 'bouncy');
          const mark = variant === 'check' ? '✓' : variant === 'error' ? '!' : String(i + 1);
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '24px 30px',
                marginBottom: 18,
                borderRadius: t.radius,
                background: t.colors.surface,
                boxShadow: '0 16px 40px rgba(0,0,0,0.28)',
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [-60, 0])}px)`,
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 999,
                  background: badgeColor,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: t.fonts.body,
                  fontWeight: 900,
                  fontSize: 32,
                  flexShrink: 0,
                  transform: `scale(${badge})`,
                }}
              >
                {mark}
              </div>
              <div style={{ fontFamily: t.fonts.body, fontWeight: 700, fontSize: 44, color: t.colors.text }}>
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
