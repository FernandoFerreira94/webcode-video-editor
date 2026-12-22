import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const stickerSchema = z.object({
  text: z.string().describe('Texto curto: "NOVO", "GRÁTIS", "50% OFF"'),
  sub: z.string().default(''),
  shape: z.enum(['selo', 'circulo', 'faixa']).default('selo'),
  x: z.number().default(0.72),
  y: z.number().default(0.22),
  rotate: z.number().default(-12),
  size: z.number().default(330),
});

/** Contorno de estrela com `points` pontas, em % (para clip-path). */
const burst = (points: number) =>
  Array.from({ length: points * 2 })
    .map((_, i) => {
      const r = i % 2 ? 41 : 50;
      const a = (i / (points * 2)) * Math.PI * 2;
      return `${50 + Math.cos(a) * r}% ${50 + Math.sin(a) * r}%`;
    })
    .join(',');

/** Adesivo de oferta: selo estrelado, círculo ou faixa que bate na tela e fica balançando. */
export const Sticker: React.FC<z.infer<typeof stickerSchema> & BaseMotionProps> = ({ text, sub = '', shape = 'selo', x = 0.72, y = 0.22, rotate = -12, size = 330, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const out = exit(frame, durationInFrames, 6);
  const p = enter(frame, fps, 0, 'bouncy');
  const ribbon = shape === 'faixa';
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          transform: `translate(-50%,-50%) scale(${interpolate(p, [0, 1], [2.2, 1]) * (1 - out * 0.45)}) rotate(${rotate + Math.sin(frame / 9) * 3}deg)`,
          opacity: Math.min(1, p * 3) * (1 - out),
          filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.45))',
        }}
      >
        <div
          style={{
            width: ribbon ? 'max-content' : size,
            height: ribbon ? 'auto' : size,
            padding: ribbon ? '18px 60px' : 0,
            background: t.colors.primary,
            clipPath: shape === 'selo' ? `polygon(${burst(14)})` : undefined,
            borderRadius: shape === 'circulo' ? '50%' : 0,
            border: shape === 'circulo' ? `10px dashed ${t.colors.accent}` : undefined,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            color: t.colors.text,
          }}
        >
          <div style={{ fontFamily: t.fonts.display, fontSize: ribbon ? 90 : size * 0.26, lineHeight: 0.95, maxWidth: ribbon ? undefined : size * 0.72 }}>{text}</div>
          {sub ? <div style={{ fontFamily: t.fonts.body, fontWeight: 800, fontSize: ribbon ? 36 : size * 0.1, color: t.colors.accent }}>{sub}</div> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
