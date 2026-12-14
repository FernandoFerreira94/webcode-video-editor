'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Player, type PlayerRef } from '@remotion/player';
import { Reel } from '../../src/compositions/Reel';
import type { Project } from '../../src/project/schema';
import { outputDuration } from '../../src/project/time';
import { useEditorStore } from './store';
import { useProjectSync } from './useProjectSync';
import { Timeline } from './Timeline';
import { Inspector } from './Inspector';
import { LibraryPanel } from './LibraryPanel';

const STATUS_LABEL = {
  salvo: 'Salvo',
  salvando: 'Salvando…',
  pendente: 'Alterações não salvas',
  erro: 'Erro ao salvar',
  conflito: 'O arquivo mudou por fora',
} as const;

export const Editor: React.FC<{ name: string; initialProject: Project; initialMtime: number }> = ({
  name,
  initialProject,
  initialMtime,
}) => {
  const store = useEditorStore(initialProject);
  const sync = useProjectSync(name, store, initialMtime);
  const { project } = store;
  const player = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pps, setPps] = useState(80);
  const [toast, setToast] = useState<string | null>(null);

  const fps = project.meta.fps;
  const duration = outputDuration(project);
  const durationInFrames = Math.max(1, Math.round(duration * fps));
  const time = frame / fps;

  // Mesmo objeto de props enquanto o projeto não muda: evita re-render do Player a cada frame.
  const inputProps = useMemo(() => ({ project }), [project]);

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
    };
  }, []);

  useEffect(() => {
    if (!sync.externalUpdate) return;
    setToast('Projeto atualizado por fora (ex.: pelo Claude)');
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [sync.externalUpdate]);

  const seek = useCallback(
    (s: number) => {
      const f = Math.min(durationInFrames - 1, Math.max(0, Math.round(s * fps)));
      player.current?.seekTo(f);
      setFrame(f);
    },
    [durationInFrames, fps],
  );

  // Atalhos de teclado (ignorados enquanto digita num campo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.code === 'Space') {
        e.preventDefault();
        player.current?.toggle();
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && store.selection) {
        e.preventDefault();
        store.removeItem(store.selection.kind, store.selection.id);
      } else if (e.key === 'Escape') {
        store.select(null);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = (e.shiftKey ? fps : 1) * (e.key === 'ArrowLeft' ? -1 : 1);
        seek((frame + step) / fps);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store, frame, fps, seek]);

  return (
    <div className="editor">
      <header className="topbar">
        <Link href="/" className="brand">
          WebCode <span>Video Editor</span>
        </Link>
        <div className="title">{project.meta.title}</div>
        <div className="actions">
          <button onClick={store.undo} disabled={!store.past.length} title="Desfazer (Ctrl+Z)">
            ↶
          </button>
          <button onClick={store.redo} disabled={!store.future.length} title="Refazer (Ctrl+Shift+Z)">
            ↷
          </button>
          <button className="primary" onClick={() => player.current?.toggle()}>
            {playing ? 'Pausar' : 'Tocar'}
          </button>
          <span className={`status ${sync.status}`} title={sync.error ?? ''}>
            {STATUS_LABEL[sync.status]}
          </span>
        </div>
      </header>

      {sync.status === 'conflito' ? (
        <div className="banner">
          O project.json foi alterado por fora enquanto você editava.
          <button onClick={sync.keepDisk}>Carregar a versão do arquivo</button>
          <button onClick={sync.keepMine}>Manter a minha</button>
        </div>
      ) : null}

      <div className="workspace">
        <LibraryPanel store={store} time={time} duration={duration} />
        <section className="stage">
          <div className="player-wrap">
            <Player
              ref={player}
              component={Reel}
              inputProps={inputProps}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={project.meta.width}
              compositionHeight={project.meta.height}
              style={{ height: '100%', aspectRatio: `${project.meta.width} / ${project.meta.height}` }}
              controls
              clickToPlay={false}
              acknowledgeRemotionLicense
            />
          </div>
        </section>
        <Inspector store={store} time={time} />
      </div>

      <footer className="dock">
        <div className="dock-bar">
          <span>
            {time.toFixed(2)}s / {duration.toFixed(2)}s
          </span>
          <label>
            Zoom
            <input type="range" min={15} max={240} value={pps} onChange={(e) => setPps(Number(e.target.value))} />
          </label>
        </div>
        <Timeline store={store} duration={duration} fps={fps} time={time} pps={pps} onSeek={seek} />
      </footer>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
};
