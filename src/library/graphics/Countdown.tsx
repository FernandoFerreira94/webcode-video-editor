import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const countdownSchema = z.object({
  from: z.number().min(1).max(10).default(3),
  step: z.number().default(0.4).describe('Segundos por número (0.4 casa com o som "contagem")'),
  end: z.string().default('JÁ!').describe('Texto que aparece no zero; vazio = nada'),
  y: z.number().default(0.4),
});

/** Contagem regressiva: cada número bate na tela dentro de um anel que se fecha. */
export const Countdown: React.FC<z.infer<typeof countdownSchema> & BaseMotionProps> = ({ from = 3, step = 0.4, end = 'JÁ!', y = 0.4, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const stepFrames = Math.max(1, step * fps);
  const index = Math.floor(frame / stepFrames);
  const local = frame - index * stepFrames;
  const done = index >= from;
  if (done && !end) return null;
  const label = done ? end : String(from - index);
  const p = enter(done ? frame - from * stepFrames : local, fps, 0, 'bouncy');
  const size = 420;
  const c = 2 * Math.PI * 190;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 6) }}>
      <div style={{ position: 'absolute', left: '50%', top: `${y * 100}%`, width: size, height: size, transform: 'translate(-50%,-50%)' }}>
        <svg width={size} height={size} viewBox="0 0 420 420" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
          <circle cx="210" cy="210" r="190" fill={`${t.colors.bg}cc`} stroke={t.colors.surface} strokeWidth="22" />
          <circle
            cx="210"
            cy="210"
            r="190"
            fill="none"
            stroke={done ? t.colors.accent : t.colors.primary}
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={done ? 0 : (c * local) / stepFrames}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: t.fonts.display,
            fontSize: done ? 150 : 260,
            color: t.colors.text,
            transform: `scale(${0.4 + p * 0.6})`,
            lineHeight: 1,
          }}
        >
          {label}
        </div>
      </div>
    </AbsoluteFill>
  );
};
