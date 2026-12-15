'use client';
import React, { useEffect, useRef, useState } from 'react';
import type { Job } from '../../src/project/jobs';
import { Icon } from '../editor/ui';
import { jobLabel } from '../useJob';
import s from './home.module.css';

/** Envio da gravação e andamento do preparo (conversão, corte das pausas, transcrição). */
export const NewVideo: React.FC<{ jobs: Record<string, Job>; onSent: () => void }> = ({ jobs, onSent }) => {
  const [sending, setSending] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = (file?: File) => {
    if (!file || sending !== null) return;
    setError(null);
    setSending(0);
    // XMLHttpRequest porque o fetch não informa o progresso do envio.
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/videos?file=${encodeURIComponent(file.name)}`);
    xhr.upload.onprogress = (e) => setSending(Math.round((100 * e.loaded) / e.total));
    xhr.onerror = () => {
      setSending(null);
      setError('O envio caiu. Confira se o editor está aberto no PC e tente de novo.');
    };
    xhr.onload = () => {
      setSending(null);
      if (xhr.status !== 200) {
        let message = 'Não consegui receber o vídeo.';
        try {
          message = JSON.parse(xhr.responseText).error ?? message;
        } catch {}
        setError(message);
      }
      onSent();
    };
    xhr.send(file);
  };

  const sendRef = useRef(send);
  sendRef.current = send;

  // Vale soltar em qualquer lugar da tela: fora do quadro, o navegador abriria o vídeo e sairia do editor.
  useEffect(() => {
    const hasFile = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes('Files'));
    const drag = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (e.relatedTarget === null) setOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      setOver(false);
      sendRef.current(e.dataTransfer?.files[0]);
    };
    window.addEventListener('dragover', drag);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', drag);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, []);

  const preparing = Object.entries(jobs).filter(([, j]) => j.kind === 'prepare' && j.state !== 'done');

  return (
    <section className={`${s.drop} ${over ? s.over : ''}`} aria-labelledby="enviar">
      <span className={s.dropIcon}>
        <Icon name="envia" size={24} />
      </span>
      <h2 id="enviar">
        {sending !== null ? (
          `Enviando ${sending}%`
        ) : (
          <>
            <span className={s.mouse}>Solte a gravação aqui</span>
            <span className={s.touch}>Envie uma gravação</span>
          </>
        )}
      </h2>
      <p className={s.hint}>{sending === null ? 'As pausas saem, a fala vira legenda e o vídeo já abre pronto para animar.' : 'Não feche esta tela até terminar.'}</p>
      {sending !== null ? <progress max={100} value={sending} aria-label="Envio do vídeo" /> : null}
      {error ? <p className="job-error" role="alert">{error}</p> : null}
      <ul className={s.preparing} aria-live="polite" hidden={!preparing.length}>
        {preparing.map(([name, j]) => (
          <li key={name}>
            <strong>{name}</strong>
            {j.state === 'error' ? <span className="job-error">{j.error}</span> : <span>{jobLabel(j)}</span>}
            {j.state === 'running' ? <progress max={100} value={j.progress ?? undefined} aria-label={`Preparo de ${name}`} /> : null}
          </li>
        ))}
      </ul>
      <input
        ref={input}
        type="file"
        accept="video/*,.mkv"
        hidden
        onChange={(e) => {
          send(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button disabled={sending !== null} onClick={() => input.current?.click()}>
        Escolher arquivo
      </button>
    </section>
  );
};
