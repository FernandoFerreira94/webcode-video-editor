import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const ratingSchema = z.object({
  value: z.number().min(0).max(5).describe('Nota de 0 a 5, aceita meio ponto'),
  label: z.string().default(''),
  y: z.number().default(0.42),
  size: z.number().default(150),
});

const STAR = 'M50 4 L61.8 36.6 L96.5 37.9 L69.1 59.4 L78.7 92.6 L50 73.2 L21.3 92.6 L30.9 59.4 L3.5 37.9 L38.2 36.6 Z';

/** Avaliação em estrelas que saltam uma a uma e enchem até a nota. */
export const Rating: React.FC<z.infer<typeof ratingSchema> & BaseMotionProps> = ({ value, label = '', y = 0.42, size = 150, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  return (
    <AbsoluteFill style={{ alignItems: 'center', opacity: 1 - exit(frame, durationInFrames, 8) }}>
      <div style={{ position: 'absolute', top: `${y * 100}%`, textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: 10, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.5))' }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const p = enter(frame, fps, i * 4, 'bouncy');
            const fill = Math.min(1, Math.max(0, value - i)) * interpolate(frame, [i * 4 + 4, i * 4 + 10], [0, 1], clamp01);
            return (
              <svg key={i} width={size} height={size} viewBox="0 0 100 100" style={{ transform: `scale(${p}) rotate(${(1 - p) * -40}deg)` }}>
                <defs>
                  <linearGradient id={`rating-star-${i}`}>
                    <stop offset={fill} stopColor={t.colors.accent} />
                    <stop offset={fill} stopColor={t.colors.surface} />
                  </linearGradient>
                </defs>
                <path d={STAR} fill={`url(#rating-star-${i})`} stroke={t.colors.bg} strokeWidth="4" strokeLinejoin="round" />
              </svg>
            );
          })}
        </div>
        {label ? (
          <div style={{ marginTop: 18, fontFamily: t.fonts.body, fontWeight: 800, fontSize: 52, color: t.colors.text, opacity: enter(frame, fps, 22), textShadow: '0 4px 14px rgba(0,0,0,0.6)' }}>
            {label}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
