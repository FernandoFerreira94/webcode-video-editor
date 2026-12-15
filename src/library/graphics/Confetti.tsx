import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const confettiSchema = z.object({
  count: z.number().min(10).max(160).default(80),
  x: z.number().default(0.5).describe('Origem da explosão, 0 a 1'),
  y: z.number().default(0.45),
  power: z.number().default(1).describe('Força da explosão'),
});

/** Explosão de confete nas cores da marca: os papéis sobem, giram e caem com gravidade. */
export const Confetti: React.FC<z.infer<typeof confettiSchema> & BaseMotionProps> = ({ count = 80, x = 0.5, y = 0.45, power = 1, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  const colors = [t.colors.primary, t.colors.accent, t.colors.text, '#22C55E', '#38BDF8'];
  const s = frame / fps;
  // Arrasto simples: a velocidade inicial morre em ~0,6 s e sobra a gravidade.
  const drag = (1 - Math.exp(-s * 2.6)) / 2.6;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 12), overflow: 'hidden' }}>
      {Array.from({ length: Math.round(count) }).map((_, i) => {
        const angle = random(`ca${i}`) * Math.PI * 2;
        const v = (500 + random(`cv${i}`) * 1300) * power;
        const w = 14 + random(`cw${i}`) * 22;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x * width + Math.cos(angle) * v * drag,
              top: y * height + Math.sin(angle) * v * drag - 500 * power * drag + 420 * s * s,
              width: w,
              height: w * (0.4 + random(`ch${i}`) * 0.9),
              background: colors[i % colors.length],
              borderRadius: i % 4 === 0 ? '50%' : 3,
              transform: `rotate(${frame * (6 + random(`cr${i}`) * 14) + i * 40}deg) scaleX(${Math.cos(frame / 4 + i)})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
