'use client';
import React, { useCallback, useEffect, useState } from 'react';
import type { Estimate } from '../../src/clone/pricing';
import { jobLabel, useJobs } from '../useJob';
import { Icon } from '../editor/ui';
import { usd } from './money';

type Info = { profile: string; ready: boolean; cost: Estimate; spent: number; budget: number; missingKeys: string[] };

/** Só aparece em projeto que veio do Clone: mostra o custo e só gera depois do clique com o valor escrito no botão. */
export const CloneButton: React.FC<{ name: string; saved: boolean }> = ({ name, saved }) => {
  const [info, setInfo] = useState<Info | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await fetch(`/api/projects/${name}/clone`).then((r) => r.json()).catch(() => null);
    setInfo(data?.clone ?? null);
  }, [name]);
  useEffect(() => void load(), [load]);

  const { jobs, refresh } = useJobs((n, j) => {
    if (n !== name || j.kind !== 'clone') return;
    if (j.state === 'error') setError(j.error ?? 'A geração falhou');
    setOpen(j.state === 'error');
    load();
  });
  const job = jobs[name];
  const making = job?.kind === 'clone' && job.state === 'running';
  if (!info) return null;

  const { cost } = info;
  const free = cost.total === 0;
  const blocked = info.missingKeys.length
    ? `Para gerar, coloque ${info.missingKeys.join(' e ')} no arquivo .env.local e reinicie o editor.`
    : !info.ready
      ? 'Este clone ainda não tem avatar ou voz cadastrados.'
      : null;

  const generate = async () => {
    setError(null);
    const res = await fetch(`/api/projects/${name}/clone`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ usd: cost.total }) });
    if (!res.ok) setError((await res.json()).error);
    load();
    refresh();
  };

  return (
    <span className="pop-wrap">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="voz" />
        {making ? jobLabel(job) : 'Gerar com o clone'}
      </button>
      {open ? (
        <div className="pop" role="group" aria-label="Gerar com o clone" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <p className="hint">Este é o ensaio. Ajuste as animações à vontade: elas são levadas para a fala de {info.profile}.</p>
          <dl className="cost">
            <dt>Voz</dt>
            <dd>{usd(cost.voice)}</dd>
            <dt>Vídeo, cerca de {Math.ceil(cost.seconds)} s</dt>
            <dd>{usd(cost.video)}</dd>
            <dt>
              <strong>Custo estimado</strong>
            </dt>
            <dd>
              <strong>{usd(cost.total)}</strong>
            </dd>
          </dl>
          <p className="hint">
            Teto deste vídeo: {usd(info.budget)}. Já gasto: {usd(info.spent)}.
          </p>
          {blocked ? <p className="hint warn">{blocked}</p> : null}
          <button className="primary" disabled={Boolean(blocked) || !saved || job?.state === 'running'} onClick={generate}>
            {free ? 'Montar com o que já foi gerado' : `Aprovar ${usd(cost.total)} e gerar`}
          </button>
          {error ? <p className="job-error" role="alert">{error}</p> : null}
        </div>
      ) : null}
    </span>
  );
};
