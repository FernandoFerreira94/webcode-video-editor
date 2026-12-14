'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Job } from '../src/project/jobs';

/** Acompanha as tarefas de todos os projetos. Consulta rápido só enquanto houver alguma em andamento. */
export const useJobs = (onFinish?: (name: string, job: Job) => void) => {
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const prev = useRef<Record<string, Job>>({});
  const cb = useRef(onFinish);
  cb.current = onFinish;

  const refresh = useCallback(async () => {
    try {
      const next: Record<string, Job> = (await (await fetch('/api/jobs')).json()).jobs;
      for (const [name, job] of Object.entries(next)) {
        if (prev.current[name]?.state === 'running' && job.state !== 'running') cb.current?.(name, job);
      }
      prev.current = next;
      setJobs(next);
    } catch {
      // editor reiniciando: tenta de novo na próxima volta
    }
  }, []);

  const busy = Object.values(jobs).some((j) => j.state === 'running');
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, busy ? 1000 : 5000);
    return () => clearInterval(t);
  }, [refresh, busy]);

  return { jobs, refresh };
};

export const jobLabel = (j: Job) => `${j.step}${j.progress !== null ? ` ${j.progress}%` : '…'}`;
