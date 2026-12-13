'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { autoSfx } from '../../src/project/auto-sfx';
import { overlays } from '../../src/library/registry';
import { transitions } from '../../src/library/transitions';
import { cameraMoves } from '../../src/library/camera';
import { newId, type EditorStore } from './store';

type Tab = 'motion' | 'transicoes' | 'camera' | 'sons' | 'midia';
type Media = { src: string; kind: 'image' | 'video' | 'audio'; bytes: number };

/** Painel da esquerda: tudo o que a biblioteca oferece; clicar adiciona no cursor. */
export const LibraryPanel: React.FC<{ store: EditorStore; time: number; duration: number }> = ({ store, time, duration }) => {
  const [tab, setTab] = useState<Tab>('motion');
  const [q, setQ] = useState('');
  const [media, setMedia] = useState<Media[]>([]);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const loadMedia = useCallback(() => {
    fetch('/api/media')
      .then((r) => r.json())
      .then((b) => setMedia(b.media ?? []))
      .catch(() => {});
  }, []);
  useEffect(() => loadMedia(), [loadMedia]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadMsg('Enviando…');
    for (const f of Array.from(files)) {
      const form = new FormData();
      form.append('file', f);
      const res = await fetch('/api/media', { method: 'POST', body: form });
      const body = await res.json();
      if (!res.ok) {
        setUploadMsg(body.error);
        return;
      }
    }
    setUploadMsg(null);
    loadMedia();
  };
  const addImage = (src: string) => {
    const def = overlays.imageCard;
    store.addItem('overlay', {
      id: newId('o'),
      type: 'imageCard',
      start: at,
      end: Math.min(duration, at + def.defaultDuration),
      props: def.schema.parse({ src, style: 'card' }),
      layer: 1,
    });
  };
  const match = (name: string, desc: string) => !q || `${name} ${desc}`.toLowerCase().includes(q.toLowerCase());
  const at = Math.round(time * 1000) / 1000;
  const { project } = store;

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
            ['midia', 'Mídia'],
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
          <>
            <li className="sfx-add">
              <span>Coloca o som padrão de cada animação e transição. Os sons que você pôs à mão ficam.</span>
              <button className="primary" onClick={() => store.setProject({ ...project, sfx: autoSfx(project) })}>
                Sons automáticos
              </button>
            </li>
            {media
              .filter((m) => m.kind === 'audio')
              .map((m) => (
                <li key={m.src} className="media-row">
                  <strong>{m.src.replace(/^(sfx|media)\//, '')}</strong>
                  <div className="media-actions">
                    <button onClick={(e) => { e.stopPropagation(); new Audio(`/${m.src}`).play(); }}>Ouvir</button>
                    <button onClick={() => store.addItem('sfx', { id: newId('s'), src: m.src, at, volume: 0.8 })}>Adicionar</button>
                  </div>
                </li>
              ))}
          </>
        )}
        {tab === 'midia' && (
          <>
            <li className="sfx-add">
              <span>Imagens e vídeos ficam em public/media. Clique numa imagem para pôr no vídeo.</span>
              <input type="file" accept="image/*,video/*,audio/*" multiple onChange={(e) => upload(e.target.files)} />
              {uploadMsg ? <span>{uploadMsg}</span> : null}
            </li>
            {media
              .filter((m) => m.kind === 'image')
              .map((m) => (
                <li key={m.src} className="media-thumb" onClick={() => addImage(m.src)}>
                  <img src={`/${m.src}`} alt="" />
                  <span>{m.src.replace(/^media\//, '')}</span>
                </li>
              ))}
          </>
        )}
      </ul>
      <p className="hint">Itens entram em {at.toFixed(2)}s (posição do cursor).</p>
    </aside>
  );
};
