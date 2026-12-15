'use client';
import React, { useEffect, useRef, useState } from 'react';

const KEY = 'editor.larguraBiblioteca';
const MIN = 260;
const DEFAULT = 300;
/** O que sobra para o trilho (84), os ajustes (336) e um vídeo ainda visível (320). Igual ao clamp de .workspace. */
const maxWidth = () => Math.max(MIN, window.innerWidth - 84 - 336 - 320);
const clamp = (w: number) => Math.round(Math.min(maxWidth(), Math.max(MIN, w)));

/**
 * Borda direita da biblioteca: arraste (ou use as setas) para mudar a largura; dois cliques voltam ao padrão.
 * Escreve a largura direto no CSS da área de trabalho para não redesenhar os cards a cada movimento.
 */
export const LibraryResizer: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const grab = useRef<number | null>(null); // largura menos a posição do ponteiro ao pegar a alça
  const [width, setWidth] = useState(DEFAULT);

  const apply = (w: number, save = true) => {
    const next = clamp(w);
    ref.current!.parentElement!.style.setProperty('--library-w', `${next}px`);
    setWidth(next);
    if (save) localStorage.setItem(KEY, String(next));
  };
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved) apply(saved, false);
  }, []);

  const current = () => ref.current!.previousElementSibling!.getBoundingClientRect().width;
  return (
    <div
      ref={ref}
      className="library-resizer"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Largura da biblioteca"
      aria-valuemin={MIN}
      aria-valuenow={width}
      aria-valuetext={`${width} pixels`}
      title="Arraste para mudar a largura. Dois cliques voltam ao padrão."
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = current() - e.clientX;
      }}
      onPointerMove={(e) => {
        if (grab.current !== null) apply(e.clientX + grab.current);
      }}
      onLostPointerCapture={() => (grab.current = null)}
      onDoubleClick={() => apply(DEFAULT)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
        if (!step) return;
        e.preventDefault();
        e.stopPropagation(); // as setas também movem o cursor do vídeo
        apply(current() + step);
      }}
    />
  );
};
