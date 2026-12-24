import React, { useId } from 'react';
import { LiquidFilter, type Drop, type LiquidLook } from './LiquidFilter';

/** Sobra em volta das gotas, em px: é onde cai a sombra e de onde a borda puxa a imagem. Curta demais, a borda fica azul. */
export const MARGIN = 140;

/**
 * Camada de vidro líquido, sem conteúdo. As gotas são medidas a partir do canto da caixa; a camada passa MARGIN px dela
 * para cada lado. O vidro só enxerga o vídeo se nenhum elemento acima tiver filter ou opacity: a opacidade vai aqui.
 */
export const LiquidGlass: React.FC<{ width: number; height: number; drops: Drop[]; opacity?: number } & LiquidLook> = ({ width, height, drops, opacity = 1, ...look }) => {
  const id = `liquid${useId().replace(/[^\w-]/g, '')}`;
  const [w, h] = [Math.ceil(width + MARGIN * 2), Math.ceil(height + MARGIN * 2)];
  const moved = drops.filter((d) => d.w > 1 && d.h > 1).map((d) => ({ ...d, x: d.x + MARGIN, y: d.y + MARGIN }));
  if (!moved.length || opacity <= 0) return null;
  return (
    <>
      <LiquidFilter id={id} width={w} height={h} drops={moved} {...look} />
      <div style={{ position: 'absolute', left: -MARGIN, top: -MARGIN, width: w, height: h, backdropFilter: `url(#${id})`, opacity }} />
    </>
  );
};
