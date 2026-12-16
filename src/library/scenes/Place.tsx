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
  'estante-madeira',
  'estante-madeira-noite',
  'ripado-madeira',
  'estante-azul',
  'estante-roxa',
  'estante-ambar',
] as const;

/** Lugares com a luz colorida renderizada à parte (`<nome>-base.jpg` + `<nome>-luz.jpg`, ver cenarios-3d/scripts/luz.py). */
const recolorable = (location: string) => location.startsWith('estante-') || location.startsWith('ripado-');

export const placeSchema = z.object({
  ...sceneFields,
  location: z.enum(LOCATIONS).default('escritorio').describe('Ambiente que aparece no fundo'),
  // Trocar o fundo é a função deste cenário; sem o recorte pronto, o vídeo fica no cartão.
  video: sceneFields.video.removeDefault().default('recorte'),
  blurBackground: z.boolean().default(true).describe('Desligue para o ambiente ficar todo nítido'),
  blur: z.number().min(0).max(30).default(5).describe('Quanto desfoca, como lente de câmera. Só vale com o desfoque ligado'),
  light: z.number().min(0.3).max(1.6).default(0.85).describe('Luz do ambiente (1 = original). Baixe para o rosto se destacar'),
  lightColor: z.string().default('').describe('Só nas estantes: muda a cor da luz de LED, sem mexer no resto'),
  kenBurns: z.boolean().default(true).describe('Aproximação lenta enquanto aparece'),
});

const cover: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };

/** Lugar (escritório, café, estúdio, estante) no fundo, com desfoque de lente. */
export const Place: React.FC<z.infer<typeof placeSchema> & BaseMotionProps> = ({
  location = 'escritorio',
  blurBackground = true,
  blur: strength = 5,
  light = 0.85,
  kenBurns = true,
  lightColor = '',
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const blur = blurBackground ? strength : 0;
  const zoom = kenBurns ? interpolate(frame, [0, durationInFrames], [1, 1.06]) : 1;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* A sobra em volta esconde a borda transparente que o desfoque cria. */}
      <div
        style={{
          position: 'absolute',
          inset: -blur * 3,
          transform: `scale(${zoom})`,
          filter: `blur(${blur}px) brightness(${light})`,
        }}
      >
        {lightColor && recolorable(location) ? (
          <>
            <Img src={staticFile(`scenes/${location}-base.jpg`)} style={cover} />
            {/* A luz foi renderizada em branco: multiplica pela cor e soma por cima da estante apagada. */}
            <AbsoluteFill style={{ isolation: 'isolate', mixBlendMode: 'screen' }}>
              <Img src={staticFile(`scenes/${location}-luz.jpg`)} style={cover} />
              <AbsoluteFill style={{ backgroundColor: lightColor, mixBlendMode: 'multiply' }} />
            </AbsoluteFill>
          </>
        ) : (
          <Img src={staticFile(`scenes/${location}.jpg`)} style={cover} />
        )}
      </div>
      <TopShade strength={0.25} />
    </AbsoluteFill>
  );
};
