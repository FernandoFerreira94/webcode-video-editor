import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const typeOnSchema = z.object({
  text: z.string().describe('Texto digitado, ex: "edita esse vídeo"'),
  label: z.string().default('').describe('Título acima da caixa, ex: "Para de pedir"'),
  placeholder: z.string().default('Pergunte à IA...'),
  charsPerSecond: z.number().default(16),
  position: z.enum(['top', 'center', 'bottom']).default('center'),
});

/** Caixa de prompt/chat com texto sendo digitado e cursor piscando. */
export const TypeOn: React.FC<z.infer<typeof typeOnSchema> & BaseMotionProps> = ({
  text,
  label = '',
  placeholder = 'Pergunte à IA...',
  charsPerSecond = 16,
  position = 'center',
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'snappy');
  const pOut = exit(frame, durationInFrames, 8);
  const typeStart = 10;
  const shown = Math.max(0, Math.floor(((frame - typeStart) / fps) * charsPerSecond));
  const typed = text.slice(0, shown);
  const cursorOn = Math.floor(frame / (fps / 2)) % 2 === 0;
  const top = { top: '14%', center: '40%', bottom: '64%' }[position];

  return (
    <AbsoluteFill style={{ alignItems: 'center', ...leave(pOut) }}>
      <div style={{ position: 'absolute', top, width: '82%', textAlign: 'center' }}>
        {label ? (
          <div
            style={{
              fontFamily: t.fonts.body,
              fontWeight: 900,
              fontSize: 72,
              color: t.colors.text,
              marginBottom: 36,
              opacity: pIn,
            }}
          >
            {label}
          </div>
        ) : null}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            padding: '30px 36px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.12)',
            border: '2px solid rgba(255,255,255,0.25)',
            backdropFilter: 'blur(12px)',
            transform: `scale(${interpolate(pIn, [0, 1], [0.85, 1])})`,
            opacity: pIn,
          }}
        >
          <div
            style={{
              flex: 1,
              textAlign: 'left',
              fontFamily: t.fonts.body,
              fontWeight: 500,
              fontSize: 46,
              color: typed ? t.colors.text : t.colors.muted,
            }}
          >
            {typed ? `"${typed}` : placeholder}
            {shown >= text.length && typed ? '"' : ''}
            <span style={{ opacity: cursorOn ? 1 : 0, color: t.colors.accent }}>|</span>
          </div>
          <div style={{ width: 64, height: 64, borderRadius: 999, background: t.colors.accent }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
