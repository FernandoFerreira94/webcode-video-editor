import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const stepsSchema = z.object({
  items: z.array(z.string()).min(2).max(5).describe('Etapas, em ordem'),
  active: z.number().default(0).describe('Até qual etapa acende (1 = só a primeira). 0 = todas, em sequência'),
  stagger: z.number().default(0.4).describe('Segundos entre etapas'),
  y: z.number().default(0.3),
});

const GAP = 150;

/** Quadro em que a primeira etapa começa a entrar. */
const START = 1;

/** Linha do tempo vertical: bolinhas numeradas ligadas por uma linha que avança etapa a etapa. */
export const Steps: React.FC<z.infer<typeof stepsSchema> & BaseMotionProps> = ({ items, active = 0, stagger = 0.4, y = 0.3, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const last = active > 0 ? Math.min(active, items.length) : items.length;
  const line = interpolate(frame, [START, START + (last - 1) * stagger * fps + 1], [0, (last - 1) * GAP], clamp01);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 8) }}>
      <div style={{ position: 'absolute', left: '10%', right: '8%', top: `${y * 100}%` }}>
        <div style={{ position: 'absolute', left: 41, top: 45, width: 8, height: (items.length - 1) * GAP, background: t.colors.surface, borderRadius: 8 }} />
        <div style={{ position: 'absolute', left: 41, top: 45, width: 8, height: line, background: t.colors.primary, borderRadius: 8 }} />
        {items.map((item, i) => {
          const p = enter(frame, fps, START + i * stagger * fps, 'bouncy');
          const on = i < last;
          return (
            <div key={i} style={{ position: 'absolute', top: i * GAP, left: 0, right: 0, display: 'flex', alignItems: 'center', gap: 30, height: 90 }}>
              <div
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: on ? t.colors.primary : t.colors.surface,
                  color: t.colors.text,
                  fontFamily: t.fonts.display,
                  fontSize: 50,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${on ? p : 1})`,
                  boxShadow: `0 0 0 6px ${t.colors.bg}`,
                }}
              >
                {i + 1}
              </div>
              <div
                style={{
                  fontFamily: t.fonts.body,
                  fontWeight: 800,
                  fontSize: 50,
                  color: t.colors.text,
                  opacity: on ? p : 0.45,
                  transform: `translateX(${on ? (1 - p) * 40 : 0}px)`,
                  textShadow: '0 4px 14px rgba(0,0,0,0.6)',
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
