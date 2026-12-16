import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const counterSchema = z.object({
  from: z.number().default(0),
  to: z.number().describe('Valor final, ex: 100'),
  prefix: z.string().default('').describe('Ex: "R$ "'),
  suffix: z.string().default('').describe('Ex: "%", "k", " clientes"'),
  label: z.string().default('').describe('Legenda abaixo do número'),
  decimals: z.number().default(0),
  countSeconds: z.number().default(1.2),
  position: z.enum(['top', 'center', 'bottom']).default('center'),
});

/** Número que conta até o valor final, com legenda. */
export const Counter: React.FC<z.infer<typeof counterSchema> & BaseMotionProps> = ({
  from = 0,
  to,
  prefix = '',
  suffix = '',
  label = '',
  decimals = 0,
  countSeconds = 1.2,
  position = 'center',
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'bouncy');
  const pOut = exit(frame, durationInFrames, 8);
  const value = interpolate(frame, [4, 4 + countSeconds * fps], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.expoOut,
  });
  // Batida quando o número chega (a curva já está no valor final uns 80% do caminho).
  const landed = (frame - 4 - countSeconds * 0.8 * fps) / (0.3 * fps);
  const punch = 1 + 0.08 * Math.sin(Math.PI * Math.min(1, Math.max(0, landed)));
  const pLabel = enter(frame, fps, 0.25 * fps);
  const formatted = value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const top = { top: '12%', center: '36%', bottom: '62%' }[position];

  return (
    <AbsoluteFill style={{ alignItems: 'center', ...leave(pOut) }}>
      <div style={{ position: 'absolute', top, textAlign: 'center', opacity: interpolate(pIn, [0, 0.5], [0, 1], clamp01), transform: `scale(${interpolate(pIn, [0, 1], [0.6, 1])})` }}>
        <div
          style={{
            fontFamily: t.fonts.display,
            fontSize: 220,
            lineHeight: 1,
            color: t.colors.primary,
            transform: `scale(${punch})`,
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 12px 30px rgba(0,0,0,0.4)',
          }}
        >
          {prefix}
          {formatted}
          {suffix}
        </div>
        {label ? (
          <div
            style={{
              marginTop: 12,
              fontFamily: t.fonts.body,
              fontWeight: 700,
              fontSize: 52,
              color: t.colors.text,
              opacity: pLabel,
              transform: `translateY(${interpolate(pLabel, [0, 1], [20, 0])}px)`,
            }}
          >
            {label}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
