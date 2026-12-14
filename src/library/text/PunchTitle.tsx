import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit, shake } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const punchTitleSchema = z.object({
  text: z.string().describe('Palavra ou frase curta de impacto, ex: "CORTADO!"'),
  position: z.enum(['top', 'center', 'bottom']).default('top'),
  color: z.enum(['primary', 'accent', 'text']).default('text'),
  size: z.number().default(150).describe('Tamanho da fonte em px (vídeo 1080 de largura)'),
  rotate: z.number().default(-4).describe('Inclinação em graus'),
  shake: z.boolean().default(true),
});

/** Título que "bate" na tela: escala com overshoot, tremida e sombra dura. */
export const PunchTitle: React.FC<z.infer<typeof punchTitleSchema> & BaseMotionProps> = ({
  text,
  position = 'top',
  color = 'text',
  size = 150,
  rotate = -4,
  shake: doShake = true,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'bouncy');
  const pOut = exit(frame, durationInFrames, 6);
  const scale = interpolate(pIn, [0, 1], [2.4, 1]) * (1 - pOut * 0.3);
  const blur = interpolate(pIn, [0, 0.6], [18, 0], clamp01);
  const s = doShake ? shake(frame - 3, 14, 12) : { x: 0, y: 0 };
  const top = { top: '14%', center: '42%', bottom: '68%' }[position];

  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top,
          fontFamily: t.fonts.display,
          fontSize: size,
          lineHeight: 1,
          color: t.colors[color],
          letterSpacing: 2,
          textTransform: 'uppercase',
          textShadow: `0 10px 0 rgba(0,0,0,0.35)`,
          transform: `translate(${s.x}px, ${s.y}px) rotate(${rotate}deg) scale(${scale})`,
          filter: `blur(${blur}px)`,
          opacity: Math.min(1, pIn * 2) * (1 - pOut),
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
