import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const iconPopSchema = z.object({
  icon: z.string().describe('Emoji ou 1-2 caracteres, ex: "🔥", "✓", "?"'),
  x: z.number().default(0.5),
  y: z.number().default(0.4),
  size: z.number().default(220),
  ring: z.boolean().default(true).describe('Anel que explode ao entrar'),
});

/** Ícone/emoji que salta com anel de impacto. */
export const IconPop: React.FC<z.infer<typeof iconPopSchema> & BaseMotionProps> = ({
  icon,
  x = 0.5,
  y = 0.4,
  size = 220,
  ring = true,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'bouncy');
  const pOut = exit(frame, durationInFrames, 6);
  const ringP = interpolate(frame, [0, 16], [0, 1], clamp01);
  const float = Math.sin(frame / 10) * 8;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          transform: `translate(-50%, -50%)`,
        }}
      >
        {ring ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: size * 1.6,
              height: size * 1.6,
              borderRadius: '50%',
              border: `${10 * (1 - ringP)}px solid ${t.colors.accent}`,
              transform: `translate(-50%, -50%) scale(${0.4 + ringP * 0.9})`,
              opacity: 1 - ringP,
            }}
          />
        ) : null}
        <div
          style={{
            fontSize: size,
            lineHeight: 1,
            color: t.colors.text,
            fontFamily: t.fonts.body,
            fontWeight: 900,
            transform: `translateY(${float}px) scale(${pIn * (1 - pOut)}) rotate(${interpolate(pIn, [0, 1], [-25, 0])}deg)`,
            filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.45))',
          }}
        >
          {icon}
        </div>
      </div>
    </AbsoluteFill>
  );
};
