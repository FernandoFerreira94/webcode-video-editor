import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const serifAccentSchema = z.object({
  lead: z.string().default('').describe('Texto reto antes do destaque, ex: "Aí você joga"'),
  accent: z.string().describe('Trecho em itálico serifado, ex: "o bruto."'),
  position: z.enum(['top', 'center', 'bottom']).default('top'),
  accentColor: z.enum(['primary', 'accent', 'text']).default('primary'),
});

/** Linha reta + destaque em itálico serifado que entra letra a letra com desfoque. */
export const SerifAccent: React.FC<z.infer<typeof serifAccentSchema> & BaseMotionProps> = ({
  lead = '',
  accent,
  position = 'top',
  accentColor = 'primary',
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pOut = exit(frame, durationInFrames, 8);
  const leadIn = enter(frame, fps, 0, 'snappy');
  const top = { top: '10%', center: '40%', bottom: '66%' }[position];
  const chars = accent.split('');

  return (
    <AbsoluteFill style={{ alignItems: 'center', ...leave(pOut) }}>
      <div style={{ position: 'absolute', top, textAlign: 'center', width: '86%' }}>
        {lead ? (
          <div
            style={{
              fontFamily: t.fonts.body,
              fontWeight: 700,
              fontSize: 64,
              color: t.colors.text,
              opacity: leadIn,
              transform: `translateY(${interpolate(leadIn, [0, 1], [24, 0])}px)`,
            }}
          >
            {lead}
          </div>
        ) : null}
        <div style={{ fontFamily: t.fonts.serif, fontStyle: 'italic', fontSize: 120, lineHeight: 1.05 }}>
          {chars.map((c, i) => {
            const d = 6 + i * 1.5;
            const p = interpolate(frame, [d, d + 10], [0, 1], clamp01);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  whiteSpace: 'pre',
                  color: t.colors[accentColor],
                  opacity: p,
                  filter: `blur(${(1 - p) * 10}px)`,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                {c}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
