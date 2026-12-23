'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { GalleryVideo } from '../../lib/server/gallery';
import { clock, excerpt, isModel, modelTitle, searchItem, stageLabel, type Bar, type Stage } from '../../src/project/gallery';
import type { Job } from '../../src/project/jobs';
import { Icon } from '../editor/ui';
import { jobLabel, useJobs } from '../useJob';
import { NewVideo } from './NewVideo';
import s from './home.module.css';

type Filter = Stage | '';

const FILTERS: { id: Filter; label: string }[] = [
  { id: '', label: 'Todos' },
  { id: 'falta', label: 'Falta animar' },
  { id: 'animado', label: 'Animados' },
  { id: 'exportado', label: 'Exportados' },
];

const running = (job?: Job) => (job?.state === 'running' ? jobLabel(job) : null);

const Cover: React.FC<{ video: GalleryVideo; eager?: boolean }> = ({ video, eager }) => {
  const [failed, setFailed] = useState<string | null>(null);
  if (!video.cover || failed === video.cover) return <span className={s.noCover}>{excerpt(video.title, 40)}</span>;
  return <img src={video.cover} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(video.cover)} />;
};

const Track: React.FC<{ bars: Bar[]; className?: string }> = ({ bars, className }) => (
  <div className={className}>
    {bars.map((b, i) => (
      <i key={i} style={{ left: `${b.left}%`, width: `${b.width}%` }} />
    ))}
  </div>
);

const Resume: React.FC<{ video: GalleryVideo; job?: Job }> = ({ video, job }) => {
  const stage = video.stage === 'falta' && video.hasCaptions ? 'Legenda pronta, falta animar' : stageLabel(video);
  return (
    <section className={s.resume} aria-labelledby="continuar">
      <div className={s.resumeCover}>
        <Cover video={video} eager />
      </div>
      <div className={s.resumeBody}>
        <p className={s.kicker}>Continue de onde parou</p>
        <h1 id="continuar">{video.title}</h1>
        {video.speech ? <p className={s.speech}>“{excerpt(video.speech, 120)}”</p> : null}
        <div className={s.track} aria-hidden="true">
          <Track bars={video.cuts} />
          <Track bars={video.motion} className={s.motion} />
        </div>
        <div className={s.resumeFoot}>
          <Link className={s.primary} href={`/editor/${video.name}`}>
            Continuar edição
          </Link>
          <span>
            {clock(video.duration)} · {running(job) ?? stage} · {video.when}
          </span>
        </div>
      </div>
    </section>
  );
};

const Card: React.FC<{ video: GalleryVideo; quote?: string; job?: Job }> = ({ video, quote, job }) => (
  <li>
    <Link className={s.card} href={`/editor/${video.name}`}>
      <span className={s.cover}>
        <Cover video={video} />
        <span className={s.duration}>{clock(video.duration)}</span>
      </span>
      <strong title={video.title}>{video.title}</strong>
      <span className={s.meta}>{running(job) ?? `${stageLabel(video)} · ${video.when.split(',')[0]}`}</span>
      {quote ? <span className={s.quote}>“{quote}”</span> : null}
    </Link>
  </li>
);

/** Clicar na capa abre o modelo para ver; o botão cria uma cópia, para o modelo continuar intacto. */
const ModelCard: React.FC<{ video: GalleryVideo }> = ({ video }) => {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'copying' | 'error'>('idle');
  const title = modelTitle(video.title);
  const use = async () => {
    setState('copying');
    try {
      const res = await fetch(`/api/projects/${video.name}/copy`, { method: 'POST' });
      if (!res.ok) throw new Error();
      router.push(`/editor/${(await res.json()).name}`);
    } catch {
      setState('error');
    }
  };
  return (
    <li className={s.model}>
      <Link className={s.card} href={`/editor/${video.name}`}>
        <span className={s.cover}>
          <Cover video={video} />
          <span className={s.duration}>{clock(video.duration)}</span>
        </span>
        <strong className={s.modelTitle}>{title}</strong>
      </Link>
      <button disabled={state === 'copying'} onClick={use} aria-label={`Usar o modelo ${title}`}>
        {state === 'copying' ? 'Criando…' : 'Usar modelo'}
      </button>
      {state === 'error' ? <p className="job-error" role="alert">Não consegui copiar. Tente de novo.</p> : null}
    </li>
  );
};

/** Primeira tela: continuar o último vídeo, enviar uma gravação e achar os outros. */
export const Gallery: React.FC<{ videos: GalleryVideo[]; query: string; filter: string }> = ({ videos: all, ...initial }) => {
  const router = useRouter();
  const [query, setQuery] = useState(initial.query);
  const [filter, setFilter] = useState<Filter>(FILTERS.find((f) => f.id === initial.filter)?.id ?? '');
  const { jobs, refresh } = useJobs(() => router.refresh());

  // Busca e filtro ficam no endereço: ao voltar do editor, a lista está como você deixou.
  const update = (q: string, f: Filter) => {
    setQuery(q);
    setFilter(f);
    const params = new URLSearchParams({ ...(q.trim() ? { busca: q } : {}), ...(f ? { etapa: f } : {}) }).toString();
    window.history.replaceState(null, '', params ? `?${params}` : '/');
  };

  const videos = all.filter((v) => !isModel(v.name));
  const models = all.filter((v) => isModel(v.name) && searchItem(v, query)).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  const [last, ...others] = videos;
  const searching = query.trim() !== '';
  // O vídeo em destaque só se repete na lista quando você está procurando algo.
  const shown = (searching || filter ? videos : others)
    .filter((v) => !filter || v.stage === filter)
    .flatMap((video) => {
      const hit = searchItem(video, query);
      return hit ? [{ video, quote: hit.quote }] : [];
    });

  return (
    <div className={s.page}>
      <header className={s.header}>
        <p className={s.logo}>
          WebCode <b>Vídeo</b>
        </p>
        <Link className={s.cloneLink} href="/clone">
          Criar com o clone
        </Link>
        {all.length ? (
          <label className={s.search}>
            <Icon name="busca" />
            <input
              type="search"
              value={query}
              placeholder="Buscar pelo nome ou pela fala"
              aria-label="Buscar pelo nome ou pela fala"
              onChange={(e) => update(e.target.value, filter)}
              onKeyDown={(e) => e.key === 'Escape' && update('', filter)}
            />
          </label>
        ) : null}
      </header>
      <main className={s.main}>
        {/* Na busca o topo some da vista, mas continua montado: um envio em andamento não pode se perder. */}
        <div className={last ? s.top : undefined} hidden={searching}>
          {last ? <Resume video={last} job={jobs[last.name]} /> : null}
          <NewVideo jobs={jobs} onSent={refresh} />
        </div>
        {videos.length > 1 || searching ? (
          <section aria-labelledby="videos">
            <div className={s.bar}>
              <h2 id="videos">{searching ? 'Resultados' : 'Seus vídeos'}</h2>
              <div className={s.filters} role="group" aria-label="Filtrar por etapa">
                {FILTERS.map((f) => (
                  <button key={f.id} aria-pressed={filter === f.id} onClick={() => update(query, f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {shown.length ? (
              <ul className={s.grid}>
                {shown.map(({ video, quote }) => (
                  <Card key={video.name} video={video} quote={quote} job={jobs[video.name]} />
                ))}
              </ul>
            ) : (
              <div className={s.empty} role="status">
                <p>{searching ? `Nenhum vídeo com “${query.trim()}” no nome ou na fala.` : 'Nenhum vídeo nesta etapa.'}</p>
                <button onClick={() => update('', '')}>Ver todos os vídeos</button>
              </div>
            )}
          </section>
        ) : null}
        {models.length ? (
          <section aria-labelledby="modelos">
            <div className={s.bar}>
              <h2 id="modelos">Modelos</h2>
              <p className={s.hint}>Abra para assistir. “Usar modelo” cria uma cópia sua para trocar os textos.</p>
            </div>
            <ul className={s.grid}>
              {models.map((video) => (
                <ModelCard key={video.name} video={video} />
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
};
