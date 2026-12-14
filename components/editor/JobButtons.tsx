'use client';
import React, { useState } from 'react';
import { jobLabel, useJobs } from '../useJob';
import { Icon } from './ui';

type Props = { name: string; saved: boolean };

const post = async (url: string, body: unknown = {}) => {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
};

/** Exporta o MP4 no próprio PC e oferece o arquivo quando fica pronto. */
export const ExportButton: React.FC<Props> = ({ name, saved }) => {
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const { jobs, refresh } = useJobs((n, j) => {
    if (n !== name || j.kind !== 'export') return;
    if (j.state === 'done') setReady(true);
    else setError(j.error ?? 'A exportação falhou');
  });
  const job = jobs[name];
  const exporting = job?.kind === 'export' && job.state === 'running';

  const run = async () => {
    setError(null);
    setReady(false);
    await post(`/api/projects/${name}/export`).catch((e) => setError(e.message));
    refresh();
  };

  return (
    <span className="pop-wrap">
      {ready && !exporting ? (
        <a className="btn" href={`/api/projects/${name}/export`} download>
          <Icon name="baixa" />
          Baixar MP4
        </a>
      ) : null}
      <button className="primary" onClick={run} disabled={!saved || job?.state === 'running'} title={saved ? '' : 'Espere salvar'}>
        {exporting ? jobLabel(job) : 'Exportar vídeo'}
      </button>
      {error ? (
        <span className="pop job-error" role="alert">
          {error}
          <button onClick={() => setError(null)}>Fechar</button>
        </span>
      ) : null}
    </span>
  );
};

/** Pede ao Claude Code deste PC para editar o projeto; a mudança aparece no editor sozinha. */
export const ClaudeButton: React.FC<Props> = ({ name, saved }) => {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState('');
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const { jobs, refresh } = useJobs((n, j) => {
    if (n !== name || j.kind !== 'claude') return;
    setMsg(j.state === 'done' ? { text: j.step } : { text: j.error ?? 'O Claude não conseguiu terminar', bad: true });
    setOpen(true);
  });
  const job = jobs[name];
  const working = job?.kind === 'claude' && job.state === 'running';
  const blocked = !saved || job?.state === 'running';

  const run = async (body: { ask?: string; build?: boolean }) => {
    setMsg(null);
    try {
      await post(`/api/projects/${name}/apply`, body);
      setAsk('');
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : String(e), bad: true });
    }
    refresh();
  };

  return (
    <span className="pop-wrap">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="motion" />
        {working ? 'Claude editando…' : 'Pedir ao Claude'}
      </button>
      {open ? (
        <form
          className="pop"
          onSubmit={(e) => {
            e.preventDefault();
            if (ask.trim()) run({ ask });
          }}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        >
          <textarea
            autoFocus
            rows={4}
            aria-label="O que o Claude deve mudar"
            placeholder="Ex.: deixa o título maior e troca a transição dos 12 segundos"
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
          />
          <button className="primary" disabled={blocked || !ask.trim()}>
            Enviar pedido
          </button>
          <button type="button" disabled={blocked} onClick={() => run({ build: true })}>
            Montar o vídeo inteiro
          </button>
          {working ? <p className="hint">O Claude está editando. Pode levar alguns minutos e o vídeo atualiza aqui sozinho.</p> : null}
          {msg ? <p className={msg.bad ? 'job-error' : 'hint'}>{msg.text}</p> : null}
        </form>
      ) : null}
    </span>
  );
};
