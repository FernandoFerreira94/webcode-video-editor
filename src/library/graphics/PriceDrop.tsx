import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const priceDropSchema = z.object({
  from: z.number().describe('Preço antigo'),
  to: z.number().describe('Preço novo'),
  prefix: z.string().default('R$ '),
  label: z.string().default('').describe('Ex: "por mês", "à vista"'),
  decimals: z.number().default(0),
  y: z.number().default(0.36),
});

/** De/por: o preço antigo é riscado e o novo desce contando, com a economia em destaque. */
export const PriceDrop: React.FC<z.infer<typeof priceDropSchema> & BaseMotionProps> = ({ from, to, prefix = 'R$ ', label = '', decimals = 0, y = 0.36, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const fmt = (n: number) => prefix + n.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const pOld = enter(frame, fps, 0, 'snappy');
  const strike = interpolate(frame, [10, 18], [0, 1], clamp01);
  const pNew = enter(frame, fps, 16, 'bouncy');
  const countEnd = 16 + 0.8 * fps;
  const value = interpolate(frame, [16, countEnd], [from, to], { ...clamp01, easing: ease.expoOut });
  const off = from > 0 ? Math.round((1 - to / from) * 100) : 0;
  const badge = enter(frame, fps, countEnd, 'bouncy');
  return (
    <AbsoluteFill style={{ alignItems: 'center', opacity: 1 - exit(frame, durationInFrames, 8) }}>
      <div style={{ position: 'absolute', top: `${y * 100}%`, textAlign: 'center' }}>
        <div style={{ position: 'relative', display: 'inline-block', fontFamily: t.fonts.body, fontWeight: 700, fontSize: 76, color: t.colors.muted, opacity: pOld }}>
          {fmt(from)}
          <div style={{ position: 'absolute', left: '-6%', top: '50%', width: `${strike * 112}%`, height: 9, background: '#EF4444', transform: 'rotate(-7deg)', borderRadius: 9 }} />
        </div>
        <div
          style={{
            fontFamily: t.fonts.display,
            fontSize: 210,
            lineHeight: 1,
            color: t.colors.accent,
            transform: `scale(${pNew})`,
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 12px 30px rgba(0,0,0,0.45)',
            whiteSpace: 'nowrap',
          }}
        >
          {fmt(value)}
        </div>
        {label ? <div style={{ fontFamily: t.fonts.body, fontWeight: 700, fontSize: 46, color: t.colors.text, opacity: pNew }}>{label}</div> : null}
        {off > 0 ? (
          <div
            style={{
              display: 'inline-block',
              marginTop: 22,
              padding: '10px 34px',
              borderRadius: 999,
              background: '#22C55E',
              color: '#fff',
              fontFamily: t.fonts.body,
              fontWeight: 900,
              fontSize: 50,
              transform: `scale(${badge}) rotate(-4deg)`,
            }}
          >
            -{off}%
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
