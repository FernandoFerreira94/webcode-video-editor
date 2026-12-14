import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';

export const emojiRainSchema = z.object({
  emojis: z.string().default('🔥 💸 🚀').describe('Emojis separados por espaço'),
  count: z.number().min(4).max(60).default(24),
  direction: z.enum(['down', 'up']).default('down').describe('up = sobem como reações de live'),
  size: z.number().default(110),
});

/** Chuva de emojis: caem (ou sobem) em tempos e tamanhos diferentes, girando de leve. */
export const EmojiRain: React.FC<z.infer<typeof emojiRainSchema> & BaseMotionProps> = ({ emojis = '🔥 💸 🚀', count = 24, direction = 'down', size = 110, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const list = emojis.split(/\s+/).filter(Boolean);
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 10), overflow: 'hidden' }}>
      {Array.from({ length: Math.round(count) }).map((_, i) => {
        const delay = random(`ed${i}`) * durationInFrames * 0.5;
        const speed = 0.7 + random(`es${i}`) * 0.8;
        const travel = ((frame - delay) / durationInFrames) * speed * 1.9;
        if (travel < 0) return null;
        const y = direction === 'down' ? -0.15 + travel * 1.3 : 1.15 - travel * 1.3;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${random(`ex${i}`) * 92}%`,
              top: y * height,
              fontSize: size * (0.6 + random(`ez${i}`) * 0.8),
              lineHeight: 1,
              transform: `translateX(${Math.sin(frame / 12 + i) * 24}px) rotate(${Math.sin(frame / 14 + i * 2) * 18}deg)`,
            }}
          >
            {list[i % list.length] ?? '🔥'}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
