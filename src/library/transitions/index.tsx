import React from 'react';
import { AbsoluteFill, interpolate, random } from 'remotion';
import { z } from 'zod';
import type { StyleTokens } from '../core/tokens';

/**
 * Transições próprias. Cada uma recebe p de 0 a 1 ao longo da janela;
 * p = 0.5 é o instante do corte (onde a imagem troca).
 *  - videoStyle: transforma a camada do vídeo (o rosto/bruto).
 *  - Overlay: desenha por cima (flash, cortina, íris...).
 */
export type TransitionDef = {
  description: string;
  schema: z.ZodTypeAny;
  videoStyle?: (p: number, props: any, ctx: { width: number; height: number }) => React.CSSProperties;
  Overlay?: React.FC<{ p: number; props: any; tokens: StyleTokens }>;
  /** Som padrão em public/sfx (sem extensão) para os sons automáticos. */
  sfx?: string;
};

const bell = (p: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, p))); // 0 → 1 → 0

export const transitions: Record<string, TransitionDef> = {
  flash: {
    sfx: 'impact',
    description: 'Clarão branco rápido no corte. Bom para mudar de assunto com energia.',
    schema: z.object({ color: z.string().default('#FFFFFF') }),
    Overlay: ({ p, props }) => (
      <AbsoluteFill style={{ background: props.color ?? '#FFFFFF', opacity: Math.pow(bell(p), 2) }} />
    ),
  },
  whipPan: {
    sfx: 'whoosh',
    description: 'Chicote lateral com desfoque de movimento. Passa sensação de velocidade.',
    schema: z.object({ direction: z.enum(['left', 'right']).default('left') }),
    videoStyle: (p, props, { width }) => {
      const dir = props.direction === 'right' ? 1 : -1;
      const dist = width * 0.6;
      const x = p < 0.5 ? dir * p * 2 * dist : -dir * (1 - p) * 2 * dist;
      return { transform: `translateX(${x}px)`, filter: `blur(${bell(p) * 40}px)` };
    },
  },
  zoomBlur: {
    sfx: 'whoosh-grave',
    description: 'Zoom para dentro com desfoque e volta. Enfatiza uma virada na fala.',
    schema: z.object({ amount: z.number().default(0.45) }),
    videoStyle: (p, props) => ({
      transform: `scale(${1 + bell(p) * (props.amount ?? 0.45)})`,
      filter: `blur(${bell(p) * 24}px) brightness(${1 + bell(p) * 0.4})`,
    }),
  },
  colorWipe: {
    sfx: 'swipe',
    description: 'Cortina diagonal na cor da marca que atravessa a tela.',
    schema: z.object({ color: z.enum(['primary', 'accent', 'text']).default('primary') }),
    Overlay: ({ p, props, tokens }) => {
      const x = interpolate(p, [0, 1], [-130, 130]);
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              inset: '-40%',
              background: tokens.colors[props.color as 'primary'] ?? tokens.colors.primary,
              transform: `translateX(${x}%) skewX(-18deg)`,
            }}
          />
        </AbsoluteFill>
      );
    },
  },
  iris: {
    sfx: 'whoosh-grave',
    description: 'Íris: um círculo fecha a imagem e reabre no novo trecho.',
    schema: z.object({ color: z.string().default('#000000') }),
    Overlay: ({ p, props }) => {
      const r = interpolate(bell(p), [0, 1], [150, 0]);
      return (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, transparent ${r}%, ${props.color ?? '#000'} ${r + 0.5}%)`,
          }}
        />
      );
    },
  },
  glitch: {
    sfx: 'glitch',
    description: 'Falha digital: separação de cores e tremida curta. Bom para humor ou "erro".',
    schema: z.object({ intensity: z.number().default(1) }),
    videoStyle: (p, props) => {
      const b = bell(p) * (props.intensity ?? 1);
      const seed = Math.floor(p * 24);
      const jx = (random(`gx${seed}`) - 0.5) * 60 * b;
      return {
        transform: `translateX(${jx}px)`,
        filter: `drop-shadow(${14 * b}px 0 0 rgba(255,0,60,0.8)) drop-shadow(${-14 * b}px 0 0 rgba(0,220,255,0.8)) contrast(${1 + b * 0.5})`,
      };
    },
    Overlay: ({ p }) => {
      const b = bell(p);
      const seed = Math.floor(p * 24);
      return (
        <AbsoluteFill style={{ opacity: b * 0.6 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${random(`gy${seed}-${i}`) * 100}%`,
                height: 4 + random(`gh${seed}-${i}`) * 30,
                background: i % 2 ? 'rgba(255,0,60,0.5)' : 'rgba(0,220,255,0.5)',
              }}
            />
          ))}
        </AbsoluteFill>
      );
    },
  },
  slideUp: {
    sfx: 'whoosh',
    description: 'Empurra a imagem para cima e o próximo trecho entra por baixo.',
    schema: z.object({}),
    videoStyle: (p, _props, { height }) => {
      const y = p < 0.5 ? -p * 2 * height * 0.35 : (1 - p) * 2 * height * 0.35;
      return { transform: `translateY(${y}px)`, filter: `blur(${bell(p) * 16}px)` };
    },
  },
};
