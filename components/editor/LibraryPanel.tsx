'use client';
import React, { useState } from 'react';
import { overlays } from '../../src/library/registry';
import { transitions } from '../../src/library/transitions';
import { cameraMoves } from '../../src/library/camera';
import { newId, type EditorStore } from './store';

type Tab = 'motion' | 'transicoes' | 'camera' | 'sons';

/** Painel da esquerda: tudo o que a biblioteca oferece; clicar adiciona no cursor. */
export const LibraryPanel: React.FC<{ store: EditorStore; time: number; duration: number }> = ({ store, time, duration }) => {
  const [tab, setTab] = useState<Tab>('motion');
  const [q, setQ] = useState('');
  const [sfxSrc, setSfxSrc] = useState('sfx/whoosh.mp3');
  const match = (name: string, desc: string) => !q || `${name} ${desc}`.toLowerCase().includes(q.toLowerCase());
  const at = Math.round(time * 1000) / 1000;

  const addOverlay = (type: string) => {
    const def = overlays[type];
    store.addItem('overlay', {
      id: newId('o'),
      type,
      start: at,
      end: Math.min(duration, at + def.defaultDuration),
      props: def.schema.parse(def.example),
      layer: 1,
    });
  };
  const addTransition = (type: string) =>
    store.addItem('transition', { id: newId('t'), type, at, duration: 0.4, props: transitions[type].schema.parse({}) });
  const addCamera = (type: string) =>
    store.addItem('camera', { id: newId('c'), type, start: at, end: Math.min(duration, at + 1.5), props: cameraMoves[type].schema.parse({}) });

  return (
    <aside className="library">
      <div className="tabs">
        {(
          [
            ['motion', 'Motion'],
            ['transicoes', 'Transições'],
            ['camera', 'Câmera'],
            ['sons', 'Sons'],
          ] as [Tab, string][]
        ).map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab !== 'sons' ? <input className="search" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
      <ul className="lib-list">
        {tab === 'motion' &&
          Object.entries(overlays)
            .filter(([n, d]) => match(n, d.description))
            .map(([n, d]) => (
              <li key={n} onClick={() => addOverlay(n)}>
                <strong>{n}</strong>
                <span>{d.description}</span>
              </li>
            ))}
        {tab === 'transicoes' &&
          Object.entries(transitions)
            .filter(([n, d]) => match(n, d.description))
            .map(([n, d]) => (
              <li key={n} onClick={() => addTransition(n)}>
                <strong>{n}</strong>
                <span>{d.description}</span>
              </li>
            ))}
        {tab === 'camera' &&
          Object.entries(cameraMoves)
            .filter(([n, d]) => match(n, d.description))
            .map(([n, d]) => (
              <li key={n} onClick={() => addCamera(n)}>
                <strong>{n}</strong>
                <span>{d.description}</span>
              </li>
            ))}
        {tab === 'sons' && (
          <li className="sfx-add">
            <span>Arquivo em public/ (a biblioteca de sons livres entra na fase 3)</span>
            <input value={sfxSrc} onChange={(e) => setSfxSrc(e.target.value)} />
            <button onClick={() => store.addItem('sfx', { id: newId('s'), src: sfxSrc, at, volume: 0.8 })}>Adicionar no cursor</button>
          </li>
        )}
      </ul>
      <p className="hint">Itens entram em {at.toFixed(2)}s (posição do cursor).</p>
    </aside>
  );
};
