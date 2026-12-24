'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { autoSfx } from '../../src/project/auto-sfx';
import { overlays } from '../../src/library/registry';
import { transitions } from '../../src/library/transitions';
import { cameraMoves } from '../../src/library/camera';
import { newId, type EditorStore } from './store';
import { CaptionsForm } from './Inspector';
import { VoicePanel } from './VoicePanel';
import { groupTypes } from './groups';
import { groupSounds } from './sound-groups';
import { LibraryResizer } from './LibraryResizer';
import { LibraryTile } from './LibraryTile';
import { MusicPanel } from './MusicPanel';
import { useAudition } from './useAudition';
import type { PreviewKind } from './Preview';
import { Icon, friendly, soundName, type IconName } from './ui';

type Tab = 'motion' | 'transicoes' | 'camera' | 'sons' | 'musica' | 'midia' | 'legenda' | 'voz';
type Media = { src: string; kind: 'image' | 'video' | 'audio'; bytes: number };

const TABS: { key: Tab; icon: IconName; label: string; search?: string }[] = [
  { key: 'motion', icon: 'motion', label: 'Animações', search: 'Buscar animação' },
  { key: 'transicoes', icon: 'trans', label: 'Transições', search: 'Buscar transição' },
  { key: 'camera', icon: 'cam', label: 'Câmera', search: 'Buscar movimento' },
  { key: 'sons', icon: 'som', label: 'Sons', search: 'Buscar som' },
  { key: 'musica', icon: 'musica', label: 'Música' },
  { key: 'midia', icon: 'midia', label: 'Mídia' },
  { key: 'legenda', icon: 'leg', label: 'Legenda' },
  { key: 'voz', icon: 'voz', label: 'Voz' },
];

/** Trilho + painel da esquerda: tudo o que a biblioteca oferece; clicar adiciona no cursor. */
export const LibraryPanel: React.FC<{ store: EditorStore; time: number; duration: number; name: string }> = ({
  store,
  time,
  duration,
  name,
}) => {
  const [tab, setTab] = useState<Tab>('motion');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<string | null>(null); // null = todos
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

  const audition = useAudition();
  const at = Math.round(time * 1000) / 1000;
  const { project } = store;
  const current = TABS.find((t) => t.key === tab)!;
  const audio = media.filter((m) => m.kind === 'audio');
  const sounds = groupSounds(audio, q, group);
  const match = (type: string, desc: string) => !q || `${friendly(type)} ${type} ${desc}`.toLowerCase().includes(q.toLowerCase());

  const addOverlay = (type: string, props?: Record<string, unknown>) => {
    const def = overlays[type];
    store.addItem('overlay', {
      id: newId('o'),
      type,
      start: at,
      end: Math.min(duration, at + def.defaultDuration),
      props: def.schema.parse(props ?? def.example),
      layer: 1,
    });
  };
  const addTransition = (type: string) =>
    store.addItem('transition', { id: newId('t'), type, at, duration: transitions[type].defaultDuration ?? 0.4, props: transitions[type].schema.parse({}) });
  const addCamera = (type: string) =>
    store.addItem('camera', { id: newId('c'), type, start: at, end: Math.min(duration, at + 1.5), props: cameraMoves[type].schema.parse({}) });

  const chips = (names: string[]) => (
    <div className="chips" role="group" aria-label="Mostrar só um grupo">
      {[null, ...names].map((name) => (
        <button key={name ?? 'tudo'} aria-pressed={group === name} onClick={() => setGroup(name)}>
          {name ?? 'Tudo'}
        </button>
      ))}
    </div>
  );
  const nothingFound = (
    <div className="lib-note">
      <span>
        Nada encontrado para “{q}”{group ? ` em ${group}` : ''}.
      </span>
      <button onClick={() => (group ? setGroup(null) : setQ(''))}>{group ? 'Buscar em tudo' : 'Limpar busca'}</button>
    </div>
  );

  const tiles = (defs: Record<string, { description: string }>, add: (type: string) => void, kind: PreviewKind) => {
    const groups = groupTypes(kind, Object.keys(defs));
    const shown = groups
      .filter((g) => !group || g.name === group)
      .map((g) => ({ ...g, types: g.types.filter((n) => match(n, defs[n].description)) }))
      .filter((g) => g.types.length);
    return (
      <>
        {chips(groups.map((g) => g.name))}
        {shown.map((g) => (
          <section key={g.name} className="lib-group" aria-label={g.name}>
            <h3>
              {g.name} <span>{g.types.length}</span>
            </h3>
            <div className="lib-grid">
              {g.types.map((n) => (
                <LibraryTile key={n} kind={kind} type={n} description={defs[n].description} onAdd={() => add(n)} />
              ))}
            </div>
          </section>
        ))}
        {shown.length ? null : nothingFound}
      </>
    );
  };

  return (
    <>
      <nav className="rail" aria-label="Biblioteca">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'on' : ''} aria-pressed={tab === t.key} onClick={() => { audition.stop(); setTab(t.key); setQ(''); setGroup(null); }}>
            <Icon name={t.icon} size={21} />
            {t.label}
          </button>
        ))}
      </nav>
      <aside className="library">
        <h2>{current.label}</h2>
        {current.search ? (
          <label className="search">
            <Icon name="busca" size={17} />
            <input placeholder={current.search} aria-label={current.search} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        ) : null}

        {tab === 'motion' && tiles(overlays, (n) => addOverlay(n), 'overlay')}
        {tab === 'transicoes' && tiles(transitions, addTransition, 'transition')}
        {tab === 'camera' && tiles(cameraMoves, addCamera, 'camera')}

        {tab === 'sons' && (
          <>
            <div className="lib-note">
              <span>Coloca o som padrão de cada animação e transição. Os sons que você pôs à mão ficam.</span>
              <button className="primary" onClick={() => store.setProject({ ...project, sfx: autoSfx(project) })}>
                Sons automáticos
              </button>
            </div>
            {chips(groupSounds(audio).map((g) => g.name))}
            {sounds.map((g) => (
              <section key={g.name} className="lib-group" aria-label={g.name}>
                <h3>
                  {g.name} <span>{g.sounds.length}</span>
                </h3>
                <ul className="lib-list">
                  {g.sounds.map((m) => (
                    <li key={m.src} className="sound-row">
                      <button className="ib" aria-label={`${audition.playing === m.src ? 'Parar' : 'Ouvir'} ${soundName(m.src)}`} onClick={() => audition.toggle(m.src)}>
                        <Icon name={audition.playing === m.src ? 'pause' : 'play'} size={15} />
                      </button>
                      <strong title={soundName(m.src)}>{g.label(soundName(m.src))}</strong>
                      <button onClick={() => store.addItem('sfx', { id: newId('s'), src: m.src, at, volume: 0.8 })}>Adicionar</button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {sounds.length || !media.length ? null : nothingFound}
          </>
        )}

        {tab === 'musica' && <MusicPanel store={store} own={audio.filter((m) => m.src.startsWith('media/'))} />}

        {tab === 'midia' && (
          <>
            <div className="lib-note">
              <span>Envie imagens, vídeos ou sons. Clique numa imagem para pôr no vídeo.</span>
              <input type="file" accept="image/*,video/*,audio/*" multiple onChange={(e) => upload(e.target.files)} />
              {uploadMsg ? <span>{uploadMsg}</span> : null}
            </div>
            <div className="lib-grid">
              {media
                .filter((m) => m.kind === 'image')
                .map((m) => (
                  <button key={m.src} className="tile" onClick={() => addOverlay('imageCard', { src: m.src, style: 'card' })}>
                    <span className="tile-box photo">
                      <img src={`/${m.src}`} alt="" />
                    </span>
                    <span className="tile-name">{soundName(m.src)}</span>
                  </button>
                ))}
            </div>
          </>
        )}

        {tab === 'legenda' && <CaptionsForm store={store} />}
        {tab === 'voz' && <VoicePanel store={store} name={name} />}

        {tab !== 'legenda' && tab !== 'voz' && tab !== 'musica' ? <p className="hint">O que você escolher entra em {at.toFixed(1).replace('.', ',')} s, onde está o cursor.</p> : null}
      </aside>
      <LibraryResizer />
    </>
  );
};
