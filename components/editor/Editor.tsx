'use client';
import React, { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Player, type PlayerRef } from '@remotion/player';
import { Reel } from '../../src/compositions/Reel';
import type { Project } from '../../src/project/schema';
import { removeRange, splitAt } from '../../src/project/cuts';
import { mapCuts, outputDuration } from '../../src/project/time';
import { findCut, useEditorStore } from './store';
import { useProjectSync } from './useProjectSync';
import { Timeline } from './Timeline';
import { Inspector } from './Inspector';
import { LibraryPanel } from './LibraryPanel';
import { NotesPanel } from './NotesPanel';
import { PlaceLayer } from './PlaceLayer';
import { ClaudeButton, ExportButton } from './JobButtons';
import { CloneButton } from '../clone/CloneButton';
import { Icon, clock } from './ui';

const STATUS_LABEL = {
  salvo: 'Salvo',
  salvando: 'Salvando…',
  pendente: 'Alterações não salvas',
  erro: 'Erro ao salvar',
  conflito: 'O arquivo mudou por fora',
} as const;

/** Campo de digitar: ali Ctrl+Z e Ctrl+X são do próprio texto. Caixinha e lista de opções não contam. */
const isTyping = (el: HTMLElement) =>
  el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'range'].includes((el as HTMLInputElement).type));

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
  const [rightTab, setRightTab] = useState<'props' | 'notes'>('props');
  const [picking, setPicking] = useState<((p: { x: number; y: number }) => void) | null>(null);
  /** Início do trecho que está sendo retirado (segundos do vídeo final); o fim é o cursor. */
  const [removing, setRemoving] = useState<number | null>(null);
  const pendingNotes = project.notes.filter((n) => n.status === 'draft' || n.status === 'sent').length;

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
    if (sync.externalUpdate) setToast('Projeto atualizado por fora (ex.: pelo Claude)');
  }, [sync.externalUpdate]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const seek = useCallback(
    (s: number) => {
      const f = Math.min(durationInFrames - 1, Math.max(0, Math.round(s * fps)));
      player.current?.seekTo(f);
      setFrame(f);
    },
    [durationInFrames, fps],
  );

  // Desfazer ou refazer pode encurtar o vídeo: o cursor não fica depois do fim.
  useEffect(() => {
    if (frame > durationInFrames - 1) seek(duration);
  }, [frame, durationInFrames, duration, seek]);

  /** Primeiro toque marca o começo, o segundo retira tudo até o cursor. */
  const removeStretch = () => {
    if (!project.source) return;
    player.current?.pause();
    if (removing === null) return setRemoving(time);
    const next = removeRange(project, removing, time);
    if (!next)
      return setToast(Math.abs(time - removing) < 1 / fps ? 'Leve o cursor até o fim da parte que quer retirar' : 'Não dá para retirar o vídeo inteiro');
    store.setProject(next);
    store.select(null);
    setRemoving(null);
    seek(Math.min(removing, time, outputDuration(next) - 1 / fps));
    setToast('Trecho retirado. Ctrl+Z desfaz');
  };

  const cutHere = () => {
    const next = splitAt(project, time);
    if (!next) return setToast(project.source ? 'Leve o cursor para dentro de um trecho do vídeo' : 'Este projeto não tem vídeo gravado para cortar');
    store.setProject(next);
    setToast('Vídeo cortado. Clique no trecho que quer tirar e aperte Delete');
  };

  const removeSelected = () => {
    const cuts = mapCuts(project);
    const cut = cuts[findCut(project, store.selection)];
    if (cut && cuts.length < 2) return setToast('Este é o único trecho do vídeo. Corte antes de apagar');
    store.removeSelected();
    if (!cut) return;
    player.current?.pause();
    // Se era o último trecho, o início dele agora é o fim do vídeo.
    seek(Math.min(cut.outStart, duration - (cut.outEnd - cut.outStart) - 1 / fps));
    setToast('Trecho apagado. Ctrl+Z desfaz');
  };

  const annotate = useCallback(() => {
    setRightTab('notes');
    setTimeout(() => document.getElementById('add-note-btn')?.click(), 0);
  }, []);

  // Atalhos de teclado (ignorados enquanto digita num campo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && !isTyping(el) && ['z', 'y', 'x'].includes(key)) {
        e.preventDefault();
        if (key === 'z' && !e.shiftKey) store.undo();
        else store.redo();
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        player.current?.toggle();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && store.selection) {
        e.preventDefault();
        removeSelected();
      } else if (e.key === 'Escape') {
        if (picking) setPicking(null);
        else if (removing !== null) setRemoving(null);
        else store.select(null);
      } else if (key === 'c' && !mod) {
        e.preventDefault();
        cutHere();
      } else if (key === 'r' && !mod) {
        e.preventDefault();
        removeStretch();
      } else if (key === 'n' && !mod) {
        e.preventDefault();
        annotate();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = (e.shiftKey ? fps : 1) * (e.key === 'ArrowLeft' ? -1 : 1);
        seek((frame + step) / fps);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store, frame, fps, seek, picking, removing, annotate]);

  return (
    <div className="editor">
      <header className="topbar">
        <Link href="/" className="ib" aria-label="Voltar para os vídeos" title="Voltar para os vídeos">
          <Icon name="volta" size={20} />
        </Link>
        <h1>{project.meta.title}</h1>
        <span className={`status ${sync.status}`} title={sync.error ?? ''}>
          {sync.status === 'salvo' ? <Icon name="ok" size={16} /> : null}
          {STATUS_LABEL[sync.status]}
        </span>
        <span className="sp" />
        <button className="ib" onClick={store.undo} disabled={!store.past.length} aria-label="Desfazer" title="Desfazer (Ctrl+Z)">
          <Icon name="undo" />
        </button>
        <button className="ib" onClick={store.redo} disabled={!store.future.length} aria-label="Refazer" title="Refazer (Ctrl+Y ou Ctrl+X)">
          <Icon name="redo" />
        </button>
        <CloneButton name={name} saved={sync.status === 'salvo'} />
        <ClaudeButton name={name} saved={sync.status === 'salvo'} />
        <ExportButton name={name} saved={sync.status === 'salvo'} />
      </header>

      {sync.status === 'conflito' ? (
        <div className="banner">
          O project.json foi alterado por fora enquanto você editava.
          <button onClick={sync.keepDisk}>Carregar a versão do arquivo</button>
          <button onClick={sync.keepMine}>Manter a minha</button>
        </div>
      ) : null}

      <div className="workspace">
        <LibraryPanel store={store} time={time} duration={duration} name={name} />
        <section className="stage">
          <div className="player-wrap" style={{ '--ratio': project.meta.width / project.meta.height } as CSSProperties}>
            <Player
              ref={player}
              component={Reel}
              inputProps={inputProps}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={project.meta.width}
              compositionHeight={project.meta.height}
              style={{ height: 'var(--fit-h)', aspectRatio: 'var(--ratio)' }}
              clickToPlay={false}
              // Cada som usa a própria tag: com o padrão (5 compartilhadas), o 6º som derruba o preview.
              numberOfSharedAudioTags={0}
              acknowledgeRemotionLicense
            />
            <div className="pin-layer">
              {project.notes
                .filter((n) => n.point && time >= n.start - 0.5 && time <= (n.end ?? n.start + 1.5))
                .map((n) => (
                  <span
                    key={n.id}
                    className={`note-pin ${n.status}`}
                    style={{ left: `${n.point!.x * 100}%`, top: `${n.point!.y * 100}%` }}
                    title={n.text}
                  />
                ))}
            </div>
            <PlaceLayer store={store} time={time} ratio={project.meta.width / project.meta.height} onGrab={() => player.current?.pause()} />
            {picking ? (
              <div
                className="pick-layer"
                style={{ aspectRatio: `${project.meta.width} / ${project.meta.height}` }}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const pt = {
                    x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000,
                    y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000,
                  };
                  picking(pt);
                  setPicking(null);
                }}
              >
                <span>Clique no lugar da tela que precisa mudar (Esc cancela)</span>
              </div>
            ) : null}
          </div>
          <div className="transport">
            <span className="tc">
              <b>{clock(time)}</b> / {clock(duration)}
            </span>
            <button className="ib" onClick={() => seek(0)} aria-label="Voltar ao início" title="Voltar ao início">
              <Icon name="back" />
            </button>
            <button className="play" onClick={() => player.current?.toggle()} aria-label={playing ? 'Pausar' : 'Tocar'} title="Tocar ou pausar (Espaço)">
              <Icon name={playing ? 'pause' : 'play'} size={20} />
            </button>
            <button className="ib" onClick={() => seek(duration)} aria-label="Ir para o fim" title="Ir para o fim">
              <Icon name="fwd" />
            </button>
            <span className="tc end">
              <button className="ib" onClick={() => player.current?.requestFullscreen()} aria-label="Tela cheia" title="Tela cheia">
                <Icon name="cheia" />
              </button>
            </span>
          </div>
        </section>
        <div className="right">
          <div className="rtabs">
            <button className={rightTab === 'props' ? 'on' : ''} onClick={() => setRightTab('props')}>
              Ajustes
            </button>
            <button className={rightTab === 'notes' ? 'on' : ''} onClick={() => setRightTab('notes')}>
              Correções{pendingNotes ? <b>{pendingNotes}</b> : null}
            </button>
          </div>
          {rightTab === 'props' ? (
            <Inspector store={store} name={name} time={time} onRemove={removeSelected} />
          ) : (
            <NotesPanel store={store} name={name} time={time} onSeek={seek} pickPoint={(cb) => setPicking(() => cb)} />
          )}
        </div>
      </div>

      <footer className="dock">
        <div className="dock-bar">
          <button className="ghost" onClick={cutHere} disabled={!project.source} title="Cortar o vídeo no cursor (C)">
            <Icon name="corte" size={17} />
            Cortar aqui
          </button>
          {removing === null ? (
            <button className="ghost" onClick={removeStretch} disabled={!project.source} title="Retirar uma parte do vídeo, a partir do cursor (R)">
              <Icon name="lixo" size={17} />
              Retirar trecho
            </button>
          ) : (
            <>
              <button className="danger" onClick={removeStretch} title="Retirar a parte marcada (R)">
                <Icon name="lixo" size={17} />
                Retirar {Math.abs(time - removing).toFixed(1).replace('.', ',')} s até aqui
              </button>
              <button className="ghost" onClick={() => setRemoving(null)} title="Cancelar (Esc)">
                Cancelar
              </button>
              <span className="dock-hint">Leve o cursor até o fim da parte que quer retirar</span>
            </>
          )}
          <button className="ghost" onClick={annotate} title="Anotar correção (N)">
            <Icon name="nota" size={17} />
            Anotar correção
          </button>
          <span className="sp" />
          <label>
            Zoom
            <input type="range" min={15} max={240} value={pps} onChange={(e) => setPps(Number(e.target.value))} />
          </label>
        </div>
        <Timeline store={store} duration={duration} fps={fps} time={time} pps={pps} removing={removing} onSeek={seek} onNoteClick={() => setRightTab('notes')} />
      </footer>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
};
