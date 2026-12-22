import React from 'react';
import { AbsoluteFill } from 'remotion';
import { z } from 'zod';

/**
 * Como o vídeo do rosto se encaixa na frente do cenário, em fração da tela (raio em px).
 * O topo fica livre nos três primeiros para o título; a legenda continua por cima do vídeo.
 */
export const FRAMES = {
  cartao: { x: 0.09, y: 0.27, w: 0.82, h: 0.6, radius: 56 },
  metade: { x: 0, y: 0.4, w: 1, h: 0.6, radius: 64 },
  circulo: { x: 0.11, y: 0.31, w: 0.78, h: 0.43875, radius: 421 },
  oculto: { x: 0, y: 1.03, w: 1, h: 1, radius: 64 },
  /** Tela cheia, sem o fundo original: precisa de `source.cutoutSrc`. Sem ele, vira `cartao`. */
  recorte: { x: 0, y: 0, w: 1, h: 1, radius: 0 },
} as const;

/** Campos que todo cenário tem, além dos seus próprios. */
export const sceneFields = {
  video: z
    .enum(['cartao', 'metade', 'circulo', 'oculto', 'recorte'])
    .default('cartao')
    .describe('Onde fica o seu vídeo enquanto o cenário aparece. Recorte tira o fundo original e põe você dentro do cenário'),
  focusY: z.number().min(0).max(1).default(0.5).describe('Altura do rosto no vídeo (0 = topo, 1 = base), para o corte centralizar nele'),
};

/** Escurece o topo para o título ficar legível sobre qualquer cenário. */
export const TopShade: React.FC<{ strength?: number }> = ({ strength = 0.75 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,${strength}) 0%, rgba(0,0,0,${strength * 0.75}) 22%, transparent 40%)` }} />
);

/** Diz se a cor hex (#RRGGBB) é clara: decide se o que vem por cima é escuro ou branco. */
export const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

/** Cor hex (#RRGGBB) com transparência. */
export const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255)
    .toString(16)
    .padStart(2, '0')}`;
