import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit, leave } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const imageCardSchema = z.object({
  src: z.string().describe('Imagem em public/ (ex: "media/print.png") ou URL'),
  caption: z.string().default(''),
  style: z.enum(['card', 'fullscreen', 'phone']).default('card'),
  kenBurns: z.boolean().default(true).describe('Zoom lento enquanto aparece'),
});

const resolveSrc = (src: string) => (/^https?:/.test(src) ? src : staticFile(src));

/** Imagem (B-roll, print, foto) que entra como cartão, tela cheia ou dentro de um celular. */
export const ImageCard: React.FC<z.infer<typeof imageCardSchema> & BaseMotionProps> = ({
  src,
  caption = '',
  style = 'card',
  kenBurns = true,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const pIn = enter(frame, fps, 0, 'smooth');
  const pOut = exit(frame, durationInFrames, 8);
  const zoom = kenBurns ? interpolate(frame, [0, durationInFrames], [1, 1.08]) : 1;

  const img = (
    <Img src={resolveSrc(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})` }} />
  );

  if (style === 'fullscreen') {
    return <AbsoluteFill style={{ opacity: pIn * (1 - pOut), overflow: 'hidden' }}>{img}</AbsoluteFill>;
  }

  const isPhone = style === 'phone';
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', ...leave(pOut) }}>
      <div
        style={{
          width: isPhone ? '52%' : '80%',
          aspectRatio: isPhone ? '9 / 19.5' : '4 / 5',
          borderRadius: isPhone ? 64 : t.radius,
          border: isPhone ? '14px solid #111' : 'none',
          overflow: 'hidden',
          boxShadow: '0 40px 100px rgba(0,0,0,0.55)',
          transform: `translateY(${interpolate(pIn, [0, 1], [140, 0])}px) rotate(${interpolate(pIn, [0, 1], [6, 0])}deg)`,
          opacity: pIn,
        }}
      >
        {img}
      </div>
      {caption ? (
        <div
          style={{
            marginTop: 36,
            fontFamily: t.fonts.body,
            fontWeight: 700,
            fontSize: 46,
            color: t.colors.text,
            opacity: pIn,
          }}
        >
          {caption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
