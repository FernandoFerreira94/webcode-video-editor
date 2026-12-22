import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { StyleTokens } from '../../core/tokens';

/** Fundo entre as cenas: cor do estilo com um foco de luz, para o vazio em volta do objeto parecer estúdio. */
export const Backdrop: React.FC<{ tokens: StyleTokens; roll?: number }> = ({ tokens, roll }) => (
  <AbsoluteFill
    style={{
      // Gira com a câmera; o tamanho extra cobre os cantos em qualquer ângulo.
      transform: roll !== undefined ? `rotate(${roll}deg) scale(2)` : undefined,
      background: `radial-gradient(ellipse 75% 55% at 50% 48%, color-mix(in srgb, ${tokens.colors.primary} 46%, ${tokens.colors.bg}) 0%, color-mix(in srgb, ${tokens.colors.primary} 14%, ${tokens.colors.bg}) 60%, ${tokens.colors.bg} 100%)`,
    }}
  />
);

/** Sombra por cima de uma face que se afasta da luz (0 a 1). */
export const Shade: React.FC<{ amount: number; from?: string }> = ({ amount, from }) =>
  amount > 0.003 ? (
    <AbsoluteFill style={{ background: from ? `linear-gradient(${from}, #000, rgba(0,0,0,.35))` : '#000', opacity: Math.min(0.92, amount) }} />
  ) : null;

/** Reflexo que corre pela face enquanto ela gira. `at` vai de 0 (fora, à esquerda) a 1 (fora, à direita). */
export const Glint: React.FC<{ at: number; strength?: number }> = ({ at, strength = 0.5 }) =>
  at > 0 && at < 1 ? (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          top: '-20%',
          bottom: '-20%',
          width: '55%',
          left: `${-75 + at * 200}%`,
          transform: 'skewX(-16deg)',
          background: `linear-gradient(90deg, transparent, rgba(255,255,255,${strength}) 45%, rgba(255,255,255,${strength * 0.7}) 55%, transparent)`,
        }}
      />
    </AbsoluteFill>
  ) : null;

/** Face plana de um objeto 3D. O recorte fica aqui dentro: overflow no grupo achataria o 3D. */
export const Face: React.FC<{ transform?: string; radius?: number; children: React.ReactNode }> = ({ transform, radius = 0, children }) => (
  <AbsoluteFill style={{ transform, borderRadius: radius, overflow: 'hidden', backfaceVisibility: 'hidden' }}>{children}</AbsoluteFill>
);

/** Espessura de uma placa: fatias finas empilhadas no eixo z, com as duas quinas mais claras. */
export const Edge: React.FC<{ thickness: number; radius: number; inset?: number; color: string; slices?: number }> = ({
  thickness,
  radius,
  inset = 0,
  color,
  slices = 9,
}) => (
  <>
    {Array.from({ length: slices }, (_, i) => {
      const k = i / (slices - 1);
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            inset: -inset,
            borderRadius: radius + (radius ? inset : 0),
            background: `color-mix(in srgb, ${color}, ${k > 0.8 || k < 0.2 ? '#fff 38%' : '#000 18%'})`,
            transform: `translateZ(${(k - 0.5) * thickness}px)`,
          }}
        />
      );
    })}
  </>
);
