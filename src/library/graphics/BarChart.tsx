import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const barChartSchema = z.object({
  title: z.string().default(''),
  bars: z
    .array(z.object({ label: z.string(), value: z.number(), highlight: z.boolean().default(false) }))
    .min(1)
    .describe('Barras na ordem de exibição; highlight pinta a barra com a cor principal'),
  unit: z.string().default(''),
});

/** Gráfico de barras horizontal que cresce em sequência. */
export const BarChart: React.FC<z.infer<typeof barChartSchema> & BaseMotionProps> = ({
  title = '',
  bars,
  unit = '',
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'smooth');
  const pOut = exit(frame, durationInFrames, 8);
  const max = Math.max(...bars.map((b) => b.value), 1);

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', ...leave(pOut) }}>
      <div
        style={{
          width: '84%',
          padding: 48,
          borderRadius: t.radius,
          background: t.colors.surface,
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
          transform: `translateY(${interpolate(pIn, [0, 1], [80, 0])}px)`,
          opacity: pIn,
        }}
      >
        {title ? (
          <div style={{ fontFamily: t.fonts.body, fontWeight: 900, fontSize: 56, color: t.colors.text, marginBottom: 36 }}>
            {title}
          </div>
        ) : null}
        {bars.map((b, i) => {
          const p = enter(frame, fps, 8 + i * 5, 'smooth');
          return (
            <div key={i} style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: t.fonts.body,
                  fontWeight: 700,
                  fontSize: 38,
                  color: t.colors.muted,
                  marginBottom: 10,
                }}
              >
                <span>{b.label}</span>
                <span style={{ color: t.colors.text }}>
                  {Math.round(b.value * p).toLocaleString('pt-BR')}
                  {unit}
                </span>
              </div>
              <div style={{ height: 34, borderRadius: 999, background: `color-mix(in srgb, ${t.colors.muted} 20%, transparent)` }}>
                <div
                  style={{
                    height: '100%',
                    width: `${(b.value / max) * 100 * p}%`,
                    borderRadius: 999,
                    background: b.highlight ? t.colors.primary : t.colors.muted,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
