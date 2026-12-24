'use client';
import React from 'react';
import { musicSrc, musicStyles, startingMusic } from '../../src/library/music';
import type { EditorStore } from './store';
import { useAudition } from './useAudition';
import { Icon, soundName } from './ui';

/** Música de fundo: uma por vídeo, repete até o fim. */
export const MusicPanel: React.FC<{ store: EditorStore; own: { src: string }[] }> = ({ store, own }) => {
  const { project } = store;
  const { music } = project;
  const { playing, toggle, stop } = useAudition();
  const set = (next: typeof music) => store.setProject({ ...project, music: next });
  const choose = (src: string) => {
    stop();
    set(music ? { ...music, src } : startingMusic(src, project.words.length > 0));
  };
  const label = (src: string) => musicStyles.find((m) => musicSrc(m.name) === src)?.label ?? soundName(src);

  const row = (src: string, title: string, about?: string) => (
    <li key={src} className="sound-row">
      <button className="ib" aria-label={`${playing === src ? 'Parar' : 'Ouvir'} ${title}`} onClick={() => toggle(src)}>
        <Icon name={playing === src ? 'pause' : 'play'} size={15} />
      </button>
      <span className="music-name">
        <strong title={title}>{title}</strong>
        {about ? <small>{about}</small> : null}
      </span>
      <button aria-label={`Usar ${title}`} aria-pressed={music?.src === src} disabled={music?.src === src} onClick={() => choose(src)}>
        {music?.src === src ? 'Em uso' : 'Usar'}
      </button>
    </li>
  );

  return (
    <>
      <div className="lib-note">
        {music ? (
          <>
            <strong>{label(music.src)}</strong>
            <label className="field number">
              <span className="field-name">Volume: {Math.round(music.volume * 100)}%</span>
              <input type="range" min={0} max={1} step={0.05} value={music.volume} onChange={(e) => set({ ...music, volume: Number(e.target.value) })} />
            </label>
            <label className="field boolean">
              <span className="field-name">Abaixar durante a fala</span>
              <input type="checkbox" checked={music.duck} onChange={(e) => set({ ...music, duck: e.target.checked })} />
            </label>
            <button onClick={() => set(null)}>Tirar a música</button>
          </>
        ) : (
          <span>Escolha uma música. Ela toca o vídeo todo e abaixa sozinha durante a fala.</span>
        )}
      </div>
      <section className="lib-group" aria-label="Estilos">
        <h3>
          Estilos <span>{musicStyles.length}</span>
        </h3>
        <ul className="lib-list">{musicStyles.map((m) => row(musicSrc(m.name), m.label, `${m.mood} · ${m.bpm} bpm`))}</ul>
      </section>
      {own.length ? (
        <section className="lib-group" aria-label="Meus arquivos">
          <h3>
            Meus arquivos <span>{own.length}</span>
          </h3>
          <ul className="lib-list">{own.map((m) => row(m.src, soundName(m.src)))}</ul>
        </section>
      ) : null}
    </>
  );
};
