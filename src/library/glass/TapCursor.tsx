import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const tapCursorSchema = z.object({
  pointer: z.enum(['seta', 'toque']).default('seta').describe('seta = mouse, para tela de computador; toque = dedo, para celular'),
  taps: z
    .array(
      z.object({
        x: z.number().min(0).max(1).default(0.5),
        y: z.number().min(0).max(1).default(0.5),
        at: z.number().min(0).default(0.8).describe('Segundos depois da entrada em que ele clica aqui'),
      }),
    )
    .min(1)
    .describe('Cliques, em ordem. O ponteiro viaja de um ao outro'),
  size: z.number().min(0.3).max(3).default(1),
});
type Props = z.infer<typeof tapCursorSchema>;

export const tapCursorCues = (props: Props) => props.taps.map((tap) => (props.pointer === 'seta' ? { at: tap.at, sfx: 'clique' } : { at: tap.at, sfx: 'toque' }));

/** Viagem até o clique, em segundos: chega um pouco antes de apertar. */
const TRAVEL = 0.6;
const SETTLE = 0.08;

/** Onde o ponteiro está no segundo `t`. Vem de baixo, à direita, para o primeiro clique. */
export const pointerAt = (taps: Props['taps'], t: number) => {
  const sorted = [...taps].sort((a, b) => a.at - b.at);
  let pos = { x: Math.min(1.05, sorted[0].x + 0.35), y: Math.min(1.05, sorted[0].y + 0.3) };
  let free = 0;
  for (const tap of sorted) {
    const end = Math.max(free, tap.at - SETTLE);
    const start = Math.max(free, end - TRAVEL);
    const p = end > start ? interpolate(t, [start, end], [0, 1], { ...clamp01, easing: ease.inOut }) : Number(t >= end);
    if (p < 1) return { x: pos.x + (tap.x - pos.x) * p, y: pos.y + (tap.y - pos.y) * p };
    pos = tap;
    free = tap.at + SETTLE;
  }
  return { x: pos.x, y: pos.y };
};

/** Ponteiro que anda pela tela e clica, com o anel e o som no mesmo quadro. */
export const TapCursor: React.FC<Props & BaseMotionProps> = ({ pointer, taps, size, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { colors } = useTokens();
  const t = frame / fps;
  const pos = pointerAt(taps, t);
  const press = Math.max(0, ...taps.map((tap) => Math.exp(-Math.pow((t - tap.at) / 0.07, 2))));
  const show = enter(frame, fps, 0, 'snappy') * (1 - exit(frame, durationInFrames, 6));
  return (
    <AbsoluteFill style={{ opacity: show }}>
      {taps.map((tap, i) => {
        const p = interpolate(t, [tap.at, tap.at + 0.5], [0, 1], { ...clamp01, easing: ease.out });
        if (p <= 0 || p >= 1) return null;
        const r = 130 * size * p;
        return <div key={i} style={{ position: 'absolute', left: tap.x * width - r, top: tap.y * height - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `${10 * (1 - p)}px solid ${colors.accent}`, boxSizing: 'border-box', opacity: 1 - p }} />;
      })}
      <div style={{ position: 'absolute', left: pos.x * width, top: pos.y * height, transform: `scale(${size * (1 - 0.18 * press)})`, transformOrigin: '0 0' }}>
        {pointer === 'seta' ? (
          <svg width={92} height={116} viewBox="0 0 23 29" style={{ display: 'block', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.45))' }}>
            <path d="M1.5 1.5v21l5.3-4.9 3.6 8.5 4.3-1.8-3.6-8.3h7.3z" fill="#111" stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
          </svg>
        ) : (
          <div style={{ width: 120, height: 120, margin: '-60px 0 0 -60px', borderRadius: 60, background: `rgba(255,255,255,${0.42 + 0.35 * press})`, border: '5px solid rgba(255,255,255,0.95)', boxShadow: '0 10px 30px rgba(0,0,0,0.4)', boxSizing: 'border-box' }} />
        )}
      </div>
    </AbsoluteFill>
  );
};
