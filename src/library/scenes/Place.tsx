import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { z } from 'zod';
import { type BaseMotionProps } from '../core/style-context';
import { TopShade, sceneFields } from './base';

/** Cada lugar é um arquivo em public/scenes. Origem e licença em docs/LIBRARY.md. */
export const LOCATIONS = [
  'escritorio',
  'escritorio-verde',
  'home-office',
  'cafe',
  'loft-claro',
  'lounge',
  'bar-azul',
  'estudio-neon',
  'estudio-escuro',
  'estudio-tv',
] as const;

export const placeSchema = z.object({
  ...sceneFields,
  location: z.enum(LOCATIONS).default('escritorio').describe('Ambiente que aparece no fundo'),
  blur: z.number().min(0).max(30).default(5).describe('Desfoque do fundo, como lente de câmera (0 = tudo nítido)'),
  light: z.number().min(0.3).max(1.6).default(0.85).describe('Luz do ambiente (1 = original). Baixe para o rosto se destacar'),
  kenBurns: z.boolean().default(true).describe('Aproximação lenta enquanto aparece'),
});

/** Lugar de verdade (escritório, café, estúdio) no fundo, com desfoque de lente. */
export const Place: React.FC<z.infer<typeof placeSchema> & BaseMotionProps> = ({
  location = 'escritorio',
  blur = 5,
  light = 0.85,
  kenBurns = true,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const zoom = kenBurns ? interpolate(frame, [0, durationInFrames], [1, 1.06]) : 1;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* A sobra em volta esconde a borda transparente que o desfoque cria. */}
      <Img
        src={staticFile(`scenes/${location}.jpg`)}
        style={{
          position: 'absolute',
          inset: -blur * 3,
          width: `calc(100% + ${blur * 6}px)`,
          height: `calc(100% + ${blur * 6}px)`,
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          filter: `blur(${blur}px) brightness(${light})`,
        }}
      />
      <TopShade strength={0.25} />
    </AbsoluteFill>
  );
};
