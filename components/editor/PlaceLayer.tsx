'use client';
import React, { useEffect, useRef, useState } from 'react';
import { ORIGINAL, moveBy, resizeAround, type Place } from '../../src/project/place';
import { isScene } from '../../src/project/frame';
import type { EditorStore } from './store';

type Box = { left: number; top: number; width: number; height: number };

/**
 * Área que o elemento realmente ocupa, em fração da tela. Os componentes usam contêineres de tela
 * cheia, então só conta o que desenha algo: texto, imagem, fundo ou borda.
 */
const measure = (layer: HTMLElement, id: string): Box | null => {
  const root = layer.parentElement?.querySelector(`[data-overlay-id="${CSS.escape(id)}"]`);
  if (!root) return null;
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  const add = (q: DOMRect) => {
    if (!q.width || !q.height) return;
    l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
  };
  for (const el of root.querySelectorAll('*')) {
    if (el.parentElement?.closest('svg')) continue;
    const s = getComputedStyle(el);
    const draws =
      /^(img|svg|video|canvas)$/i.test(el.tagName) ||
      s.backgroundImage !== 'none' ||
      !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) ||
      parseFloat(s.borderTopWidth) > 0;
    if (draws) {
      add(el.getBoundingClientRect());
      continue;
    }
    for (const n of el.childNodes) {
      if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      add(range.getBoundingClientRect());
    }
  }
  if (l > r) return null;
  const f = layer.getBoundingClientRect();
  return { left: (l - f.left) / f.width, top: (t - f.top) / f.height, width: (r - l) / f.width, height: (b - t) / f.height };
};

const centerOf = (b: Box) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

type Props = { store: EditorStore; time: number; ratio: number; onGrab: () => void };

/** Camada sobre o preview: clicar seleciona a animação, arrastar move, puxar o canto muda o tamanho. */
export const PlaceLayer: React.FC<Props> = ({ store, time, ratio, onGrab }) => {
  const ref = useRef<HTMLDivElement>(null);
  const live = useRef(store);
  live.current = store;
  const [box, setBox] = useState<Box | null>(null);
  const [snap, setSnap] = useState({ x: false, y: false });
  const selected = store.selection?.kind === 'overlay' ? store.selection.id : null;
  // Cenário ocupa a tela toda: não tem moldura nem arraste, escolhe-se pela linha do tempo.
  const id = store.project.overlays.some((o) => o.id === selected && isScene(o)) ? null : selected;

  // A animação se mexe a cada quadro: a moldura acompanha enquanto houver algo selecionado.
  useEffect(() => {
    setBox(null);
    if (!id) return;
    let raf = 0;
    let last = '';
    const tick = () => {
      const next = ref.current ? measure(ref.current, id) : null;
      const key = JSON.stringify(next);
      if (key !== last) {
        last = key;
        setBox(next);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [id]);

  const hit = (e: React.PointerEvent) => {
    const f = ref.current!.getBoundingClientRect();
    const x = (e.clientX - f.left) / f.width;
    const y = (e.clientY - f.top) / f.height;
    const inside = (b: Box) => x >= b.left && x <= b.left + b.width && y >= b.top && y <= b.top + b.height;
    const found = store.project.overlays
      .filter((o) => !isScene(o) && time >= o.start - 0.05 && time < o.end)
      .flatMap((o, i) => {
        const b = measure(ref.current!, o.id);
        return b && inside(b) ? [{ o, i, b }] : [];
      })
      .sort((a, b) => b.o.layer - a.o.layer || b.i - a.i);
    // O que já está selecionado tem prioridade: dá para arrastar mesmo com outro por cima.
    return found.find(({ o }) => o.id === id) ?? found[0];
  };

  /** Segue o ponteiro até soltar. O histórico guarda só um passo por arraste. */
  const follow = (e: React.PointerEvent, overlayId: string, next: (dx: number, dy: number, ev: PointerEvent) => Place) => {
    e.preventDefault();
    e.stopPropagation();
    onGrab();
    const f = ref.current!.getBoundingClientRect();
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - e.clientX;
      const dy = ev.clientY - e.clientY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) live.current.checkpoint();
      moved = true;
      live.current.updateItem('overlay', overlayId, { place: next(dx / f.width, dy / f.height, ev) }, false);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      setSnap({ x: false, y: false });
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const grab = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const found = hit(e);
    if (!found) return store.select(null);
    const { o, b } = found;
    store.select({ kind: 'overlay', id: o.id });
    follow(e, o.id, (dx, dy, ev) => {
      const m = moveBy(o.place ?? ORIGINAL, centerOf(b), dx, dy, ev.altKey ? 0 : undefined);
      setSnap({ x: m.snapX, y: m.snapY });
      return m.place;
    });
  };

  const resize = (e: React.PointerEvent) => {
    const o = store.project.overlays.find((x) => x.id === id);
    if (!o || !box) return;
    const from = o.place ?? ORIGINAL;
    const center = centerOf(box);
    const f = ref.current!.getBoundingClientRect();
    const dist = (x: number, y: number) => Math.hypot(x - f.left - center.x * f.width, y - f.top - center.y * f.height);
    const start = Math.max(8, dist(e.clientX, e.clientY));
    follow(e, o.id, (_dx, _dy, ev) => resizeAround(from, center, (from.scale * dist(ev.clientX, ev.clientY)) / start));
  };

  const pct = (n: number) => `${n * 100}%`;
  return (
    <div ref={ref} className="place-layer" style={{ aspectRatio: ratio }} onPointerDown={grab}>
      {snap.x ? <i className="guide v" /> : null}
      {snap.y ? <i className="guide h" /> : null}
      {box ? (
        <div className="place-box" style={{ left: pct(box.left), top: pct(box.top), width: pct(box.width), height: pct(box.height) }}>
          {['nw', 'ne', 'sw', 'se'].map((c) => (
            <span key={c} className={`grip ${c}`} onPointerDown={resize} />
          ))}
        </div>
      ) : null}
    </div>
  );
};
