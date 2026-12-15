'use client';
import React, { useState } from 'react';
import { jobLabel, useJobs } from '../useJob';

/** Tira o fundo da gravação neste PC. Quando termina, a tarefa grava o recorte no projeto e o editor recarrega sozinho. */
export const CutoutButton: React.FC<{ name: string }> = ({ name }) => {
  const [error, setError] = useState<string | null>(null);
  const { jobs, refresh } = useJobs((n, j) => {
    if (n === name && j.kind === 'cutout' && j.state === 'error') setError(j.error ?? 'O recorte falhou');
  });
  const job = jobs[name];
  const busy = job?.state === 'running';

  const run = async () => {
    setError(null);
    try {
      const res = await fetch(`/api/projects/${name}/cutout`, { method: 'POST' });
      if (!res.ok) throw new Error((await res.json()).error);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    refresh();
  };

  return (
    <div className="form">
      <p className="hint warn">Para entrar no cenário, seu vídeo precisa ser recortado uma vez. Até lá, ele aparece num cartão.</p>
      <button className="primary" onClick={run} disabled={busy}>
        {busy && job.kind === 'cutout' ? jobLabel(job) : 'Tirar o fundo do meu vídeo'}
      </button>
      <p className="hint">Roda neste PC, de graça, e leva alguns minutos. Você pode continuar editando.</p>
      {error ? (
        <p className="job-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};
