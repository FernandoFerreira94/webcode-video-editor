'use client';
import { useEffect, useRef, useState } from 'react';
import type { Project } from '../../src/project/schema';
import type { EditorStore } from './store';

export type SyncStatus = 'salvo' | 'salvando' | 'pendente' | 'erro' | 'conflito';

/**
 * Salva sozinho (800 ms depois da última mudança) e percebe quando o arquivo
 * muda por fora — por exemplo, quando o Claude edita o project.json.
 */
export const useProjectSync = (name: string, store: EditorStore, initialMtime: number) => {
  const [status, setStatus] = useState<SyncStatus>('salvo');
  const [error, setError] = useState<string | null>(null);
  const [externalUpdate, setExternalUpdate] = useState<number | null>(null);
  const mtime = useRef(initialMtime);
  const saving = useRef(false);
  const latest = useRef(store.project);
  latest.current = store.project;
  const queue = useRef<Promise<void>>(Promise.resolve());

  /** Um salvamento por vez: em paralelo, o segundo usaria um mtime velho e acusaria conflito falso. */
  const save = (project: Project, force = false) => {
    queue.current = queue.current.then(() => put(project, force));
    return queue.current;
  };

  const put = async (project: Project, force: boolean) => {
    saving.current = true;
    setStatus('salvando');
    try {
      const res = await fetch(`/api/projects/${name}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ project, baseMtime: mtime.current, force }),
      });
      const body = await res.json();
      if (res.status === 409) {
        setStatus('conflito');
        return;
      }
      if (!res.ok) throw new Error(body.error ?? 'Falha ao salvar');
      mtime.current = body.mtime;
      store.dispatch({ type: 'saved', project });
      setStatus(latest.current === project ? 'salvo' : 'pendente');
      setError(null);
    } catch (e) {
      setStatus('erro');
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      saving.current = false;
    }
  };

  // autosave
  useEffect(() => {
    if (!store.dirty || status === 'conflito') return;
    setStatus('pendente');
    const t = setTimeout(() => save(store.project), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.project, store.dirty]);

  // detecta mudança externa
  useEffect(() => {
    const poll = setInterval(async () => {
      if (saving.current) return;
      try {
        const res = await fetch(`/api/projects/${name}?meta=1`, { cache: 'no-store' });
        if (!res.ok) return;
        const { mtime: remote } = (await res.json()) as { mtime: number };
        // Um salvamento pode ter começado durante a consulta: o mtime novo seria o nosso.
        if (saving.current || remote <= mtime.current + 1) return;
        if (store.dirty) {
          setStatus('conflito');
          return;
        }
        await reload();
        setExternalUpdate(Date.now());
      } catch {
        // offline momentâneo: tenta de novo no próximo ciclo
      }
    }, 2000);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, store.dirty]);

  const reload = async () => {
    const res = await fetch(`/api/projects/${name}`, { cache: 'no-store' });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error);
    mtime.current = body.mtime;
    store.dispatch({ type: 'load', project: body.project });
    setStatus('salvo');
  };

  return {
    status,
    error,
    externalUpdate,
    /** Conflito: descarta o que está na tela e carrega o arquivo. */
    keepDisk: reload,
    /** Conflito: grava a versão da tela por cima do arquivo. */
    keepMine: () => save(store.project, true),
  };
};
