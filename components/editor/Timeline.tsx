'use client';
import React, { useMemo, useRef } from 'react';
import { mapCuts, outputWords } from '../../src/project/time';
import { cutId, type EditorStore, type Selection, type TrackKind } from './store';
import { Icon, clock, friendly, soundName, type IconName } from './ui';

type Props = {
  store: EditorStore;
  duration: number; // segundos do vídeo final
  fps: number;
  time: number; // segundos
  pps: number; // pixels por segundo (zoom)
  removing?: number | null; // início do trecho a retirar; o fim é o cursor
  onSeek: (seconds: number) => void;
  onNoteClick?: (id: string) => void;
};

const LABEL_W = 124;
const ROW_H = 43;

type Block = { kind: TrackKind; id: string; start: number; end: number; label: string };

/** Distribui blocos em faixas para que não se sobreponham na tela. */
const toLanes = (blocks: Block[]) => {
  const lanes: Block[][] = [];
  [...blocks]
    .sort((a, b) => a.start - b.start)
    .forEach((b) => {
      const lane = lanes.find((l) => l[l.length - 1].end <= b.start + 1e-3);
      if (lane) lane.push(b);
      else lanes.push([b]);
    });
  return lanes.length ? lanes : [[]];
};

const Row: React.FC<{ label: string; icon?: IconName; width: number; children: React.ReactNode }> = ({ label, icon, width, children }) => (
  <div className="tl-row" style={{ height: ROW_H }}>
    <div className="tl-label" style={{ width: LABEL_W }}>
      {icon && label ? <Icon name={icon} size={16} /> : null}
      {label}
    </div>
    <div className="tl-lane" style={{ width }}>
      {children}
    </div>
  </div>
);

export const Timeline: React.FC<Props> = ({ store, duration, fps, time, pps, removing, onSeek, onNoteClick }) => {
  const { project, selection } = store;
  const width = Math.max(1, duration * pps);
  const scrollRef = useRef<HTMLDivElement>(null);
  const snap = (s: number) => Math.max(0, Math.round(s * fps) / fps);

  const cuts = useMemo(() => mapCuts(project), [project]);
  const words = useMemo(() => outputWords(project), [project]);
  const overlayLanes = useMemo(
    () =>
      toLanes(project.overlays.map((o) => ({ kind: 'overlay' as const, id: o.id, start: o.start, end: o.end, label: friendly(o.type) }))),
    [project.overlays],
  );
  const cameraLanes = useMemo(
    () => toLanes(project.camera.map((c) => ({ kind: 'camera' as const, id: c.id, start: c.start, end: c.end, label: friendly(c.type) }))),
    [project.camera],
  );

  const xToTime = (clientX: number) => {
    const el = scrollRef.current!;
    const rect = el.getBoundingClientRect();
    return Math.min(duration, Math.max(0, (clientX - rect.left - LABEL_W + el.scrollLeft) / pps));
  };

  const scrub = (e: React.PointerEvent) => {
    onSeek(snap(xToTime(e.clientX)));
    const move = (ev: PointerEvent) => onSeek(snap(xToTime(ev.clientX)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  /**
   * Um passo de desfazer por arraste, guardado só quando o ponteiro anda de verdade:
   * um clique para selecionar não pode ocupar o histórico nem apagar o que dá para refazer.
   */
  const startsMoving = (x0: number) => {
    let moved = false;
    return (x: number) => {
      if (!moved && Math.abs(x - x0) < 3) return false;
      if (!moved) store.checkpoint();
      return (moved = true);
    };
  };

  /** Arrastar bloco: mode move | start | end. */
  const dragBlock = (e: React.PointerEvent, b: Block, mode: 'move' | 'start' | 'end') => {
    e.stopPropagation();
    store.select({ kind: b.kind, id: b.id });
    const x0 = e.clientX;
    const moving = startsMoving(x0);
    const len = b.end - b.start;
    const min = 1 / fps;
    const move = (ev: PointerEvent) => {
      if (!moving(ev.clientX)) return;
      const dt = (ev.clientX - x0) / pps;
      let start = b.start;
      let end = b.end;
      if (mode === 'move') {
        start = snap(Math.min(duration - len, b.start + dt));
        end = snap(start + len);
      } else if (mode === 'start') start = snap(Math.min(b.end - min, b.start + dt));
      else end = snap(Math.min(duration, Math.max(b.start + min, b.end + dt)));
      store.updateItem(b.kind, b.id, { start, end }, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const dragMarker = (e: React.PointerEvent, kind: 'transition' | 'sfx', id: string, at: number) => {
    e.stopPropagation();
    store.select({ kind, id });
    const x0 = e.clientX;
    const moving = startsMoving(x0);
    const move = (ev: PointerEvent) => {
      if (!moving(ev.clientX)) return;
      store.updateItem(kind, id, { at: snap(Math.min(duration, at + (ev.clientX - x0) / pps)) }, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const isSel = (kind: NonNullable<Selection>['kind'], id: string) => selection?.kind === kind && selection.id === id;

  const renderBlocks = (lane: Block[], cls: string) =>
    lane.map((b) => (
      <div
        key={b.id}
        className={`tl-block ${cls} ${isSel(b.kind, b.id) ? 'sel' : ''}`}
        style={{ left: b.start * pps, width: Math.max(6, (b.end - b.start) * pps) }}
        onPointerDown={(e) => dragBlock(e, b, 'move')}
        title={`${b.label} · ${b.start.toFixed(2)}s → ${b.end.toFixed(2)}s`}
      >
        <span className="tl-handle l" onPointerDown={(e) => dragBlock(e, b, 'start')} />
        <span className="tl-text">{b.label}</span>
        <span className="tl-handle r" onPointerDown={(e) => dragBlock(e, b, 'end')} />
      </div>
    ));

  const ticks = useMemo(() => {
    const step = pps >= 120 ? 0.5 : pps >= 50 ? 1 : pps >= 20 ? 2 : 5;
    return Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) => i * step);
  }, [duration, pps]);

  return (
    <div className="timeline" ref={scrollRef}>
      <div style={{ width: width + LABEL_W, position: 'relative' }}>
        <div className="tl-row tl-ruler" onPointerDown={scrub}>
          <div className="tl-label" style={{ width: LABEL_W }}>
          </div>
          <div className="tl-lane" style={{ width }}>
            {ticks.map((t) => (
              <span key={t} className="tl-tick" style={{ left: t * pps }}>
                {Number.isInteger(t) ? clock(t) : ''}
              </span>
            ))}
          </div>
        </div>

        <Row width={width} label="Vídeo" icon="midia">
          {cuts.map((c, i) => (
            <div
              key={i}
              className={`tl-block video ${isSel('cut', cutId(c)) ? 'sel' : ''}`}
              style={{ left: c.outStart * pps, width: (c.outEnd - c.outStart) * pps }}
              onPointerDown={() => store.select({ kind: 'cut', id: cutId(c) })}
              title={`Trecho de ${(c.outEnd - c.outStart).toFixed(2)}s`}
            />
          ))}
        </Row>

        <Row width={width} label="Legenda" icon="leg">
          {words.map((w, i) => (
            <div key={i} className="tl-word" style={{ left: w.start * pps, width: Math.max(2, (w.end - w.start) * pps) }}>
              {pps > 60 ? w.text : ''}
            </div>
          ))}
        </Row>

        {overlayLanes.map((lane, i) => (
          <Row width={width} key={`o${i}`} label={i === 0 ? 'Animações' : ''} icon="motion">
            {renderBlocks(lane, 'overlay')}
          </Row>
        ))}

        <Row width={width} label="Transições" icon="trans">
          {project.transitions.map((t) => (
            <div
              key={t.id}
              className={`tl-marker transition ${isSel('transition', t.id) ? 'sel' : ''}`}
              style={{ left: t.at * pps, width: Math.max(8, t.duration * pps), marginLeft: -(Math.max(8, t.duration * pps) / 2) }}
              onPointerDown={(e) => dragMarker(e, 'transition', t.id, t.at)}
              title={`${friendly(t.type)} em ${t.at.toFixed(2)}s`}
            >
              <span className="tl-text">{friendly(t.type)}</span>
            </div>
          ))}
        </Row>

        {cameraLanes.map((lane, i) => (
          <Row width={width} key={`c${i}`} label={i === 0 ? 'Câmera' : ''} icon="cam">
            {renderBlocks(lane, 'camera')}
          </Row>
        ))}

        <Row width={width} label="Sons" icon="som">
          {project.sfx.map((s) => (
            <div
              key={s.id}
              className={`tl-block sound ${isSel('sfx', s.id) ? 'sel' : ''}`}
              style={{ left: s.at * pps, width: Math.max(28, 1.2 * pps) }}
              onPointerDown={(e) => dragMarker(e, 'sfx', s.id, s.at)}
              title={`${soundName(s.src)} em ${s.at.toFixed(2)}s`}
            >
              <span className="tl-text">{soundName(s.src)}</span>
            </div>
          ))}
        </Row>

        <Row width={width} label="Correções" icon="nota">
          {project.notes.map((n) => (
            <div
              key={n.id}
              className={`tl-note ${n.status}`}
              style={{ left: n.start * pps }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSeek(n.start);
                onNoteClick?.(n.id);
              }}
              title={n.text || '(sem texto)'}
            />
          ))}
        </Row>

        {removing != null ? (
          <div className="tl-removing" style={{ left: LABEL_W + Math.min(removing, time) * pps, width: Math.max(2, Math.abs(time - removing) * pps) }} />
        ) : null}
        <div className="tl-playhead" style={{ left: LABEL_W + time * pps }}>
          <span>{clock(time)}</span>
        </div>
      </div>
    </div>
  );
};
