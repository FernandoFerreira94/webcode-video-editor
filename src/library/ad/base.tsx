import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens } from '../core/style-context';
import { alpha } from '../scenes/base';

/**
 * Quadro comum dos cards de anúncio: ocupa a faixa de baixo (58% a 82% da altura), deixa o rosto livre
 * e a legenda logo acima, e termina antes dos botões do Instagram.
 */
export const AdPanel: React.FC<{ tag: string; status?: string; statusOn?: boolean; durationInFrames: number; children: React.ReactNode }> = ({
  tag,
  status,
  statusOn = true,
  durationInFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'snappy');
  const pOut = exit(frame, durationInFrames, 6);
  return (
    <AbsoluteFill style={{ opacity: 1 - pOut, fontFamily: t.fonts.body }}>
      <AbsoluteFill
        style={{
          opacity: Math.min(1, pIn),
          background: `linear-gradient(180deg, transparent 46%, ${alpha(t.colors.bg, 0.82)} 62%, ${alpha(t.colors.bg, 0.96)} 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top: '58%',
          height: 460,
          boxSizing: 'border-box',
          padding: '30px 40px 36px',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: t.radius,
          overflow: 'hidden',
          background: `linear-gradient(160deg, ${alpha(t.colors.surface, 0.97)}, ${alpha(t.colors.bg, 0.97)})`,
          border: `2px solid ${alpha(t.colors.text, 0.12)}`,
          boxShadow: '0 40px 90px rgba(0,0,0,0.55)',
          opacity: Math.min(1, pIn * 1.4),
          transform: `translateY(${interpolate(pIn, [0, 1], [90, 0]) - pOut * 24}px) scale(${interpolate(pIn, [0, 1], [0.96, 1])})`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 26, fontWeight: 700, color: t.colors.muted }}>
          <span style={{ width: 12, height: 12, borderRadius: 9, background: t.colors.primary }} />
          <span style={{ flex: 1 }}>{tag}</span>
          {status ? <span style={{ color: statusOn ? t.colors.primary : t.colors.muted }}>{status}</span> : null}
        </div>
        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Progresso 0 a 1 com início e duração em quadros, para traços e barras. */
export const draw = (frame: number, from: number, frames: number) =>
  interpolate(frame, [from, from + frames], [0, 1], { ...clamp01, easing: ease.out });

/** Tamanho de letra que faz o texto caber em `width` px numa linha só. `perChar` = largura média da letra. */
export const fitText = (text: string, width: number, max: number, perChar = 0.6) =>
  Math.min(max, width / Math.max(1, text.length * perChar));
