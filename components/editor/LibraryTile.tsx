'use client';
import { Thumbnail } from '@remotion/player';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PREVIEW, Preview, previewTiming, type PreviewKind } from './Preview';
import { friendly } from './ui';

/**
 * Card da biblioteca: mostra o próprio efeito. Parado num quadro que o representa; roda do começo
 * com o mouse em cima ou com o foco do teclado. No toque não existe "passar o mouse", então roda à vista.
 * Os cards fora da tela nem são montados: a biblioteca tem mais de 100.
 *
 * Usa Thumbnail com relógio próprio em vez de Player: cada Player abre um contexto de áudio, que o
 * navegador bloqueia até o primeiro clique na página, e a prévia ficaria congelada até lá.
 */
export const LibraryTile: React.FC<{ kind: PreviewKind; type: string; description: string; onAdd: () => void }> = ({
  kind,
  type,
  description,
  onAdd,
}) => {
  const box = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  const { durationInFrames, poster } = previewTiming(kind, type);
  const [frame, setFrame] = useState(poster);
  const inputProps = useMemo(() => ({ kind, type }), [kind, type]);

  useEffect(() => {
    const touch = matchMedia('(hover: none)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (touch) setActive(e.isIntersecting);
    });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!active) {
      setFrame(poster);
      return;
    }
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      // O primeiro quadro pode vir com um horário um pouco anterior ao start.
      setFrame(Math.floor((Math.max(0, now - start) / 1000) * PREVIEW.fps) % durationInFrames);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, poster, durationInFrames]);

  return (
    <button
      className="tile"
      title={description}
      onClick={onAdd}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(false)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(true)}
      onBlur={() => setActive(false)}
    >
      <span className="tile-box preview" ref={box} aria-hidden="true">
        {visible ? (
          <Thumbnail
            component={Preview}
            inputProps={inputProps}
            frameToDisplay={frame}
            durationInFrames={durationInFrames}
            fps={PREVIEW.fps}
            compositionWidth={PREVIEW.width}
            compositionHeight={PREVIEW.height}
            style={{ width: '100%', height: '100%' }}
          />
        ) : null}
      </span>
      <span className="tile-name">{friendly(type)}</span>
    </button>
  );
};
