import React from 'react';
import type { Tone } from './materials';

/** Ícones de traço dos cartões de vidro, na grade de 24. */
const PATHS = {
  calendario: 'M5 6h14v14H5zM5 10h14M9 3v5M15 3v5',
  dinheiro: 'M12 3v18M16.5 7.5C16 6 14.3 5.2 12 5.2c-2.6 0-4.4 1.2-4.4 3.2 0 4.4 9 2.4 9 7 0 2-1.9 3.4-4.6 3.4-2.5 0-4.4-1-4.9-2.8',
  mensagem: 'M4 5h16v11H11l-5 4v-4H4z',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6',
  ia: 'M12 3l2 6.5 6.5 2.5-6.5 2.5L12 21l-2-6.5L3.5 12 10 9.5z',
  dados: 'M5 20v-7M12 20V5M19 20v-10',
  aviso: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  carrinho: 'M3 4h2.5l2.2 11h10l2.3-8H6.5M9 20h.01M17 20h.01',
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  coracao: 'M12 20s-8-4.8-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.2 12 20 12 20z',
  foguete: 'M12 3c4 3 5 7 5 11H7c0-4 1-8 5-11zM7 12l-3 5h3M17 12l3 5h-3M12 17v4M12 9h.01',
  cadeado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  tempo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.5l3.5 2',
} as const;

export const glassIcons = ['nenhum', 'calendario', 'dinheiro', 'mensagem', 'pessoa', 'ia', 'dados', 'aviso', 'codigo', 'tempo', 'carrinho', 'casa', 'coracao', 'foguete', 'cadeado'] as const;

export const GlassIcon: React.FC<{ name: (typeof glassIcons)[number]; size: number; tone: Tone }> = ({ name, size, tone }) =>
  name === 'nenhum' ? null : (
    <div style={{ width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0, ...tone.icon.box }}>
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke={tone.icon.stroke} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name]} />
      </svg>
    </div>
  );
