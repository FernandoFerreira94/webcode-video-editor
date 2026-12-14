'use client';
import { useCallback, useReducer } from 'react';
import type { Project } from '../../src/project/schema';
import { removeCut } from '../../src/project/cuts';
import { mapCuts } from '../../src/project/time';

export type TrackKind = 'overlay' | 'transition' | 'camera' | 'sfx';
/** 'cut' é um trecho do vídeo gravado; não tem id no projeto, então vale o início dele no bruto (ver cutId). */
export type Selection = { kind: TrackKind | 'cut'; id: string } | null;

type State = { project: Project; past: Project[]; future: Project[]; selection: Selection; dirty: boolean };

type Action =
  | { type: 'set'; project: Project; record: boolean }
  | { type: 'checkpoint' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'select'; selection: Selection }
  | { type: 'load'; project: Project }
  | { type: 'saved'; project: Project };

const HISTORY = 100;

/** Mantém a seleção só se o elemento ainda existe na versão do projeto que entrou. */
const keep = (selection: Selection, p: Project) => (selection && findItem(p, selection) ? selection : null);

export const reducer = (s: State, a: Action): State => {
  switch (a.type) {
    case 'set':
      return a.record
        ? { ...s, project: a.project, past: [...s.past, s.project].slice(-HISTORY), future: [], dirty: true }
        : { ...s, project: a.project, dirty: true };
    case 'checkpoint':
      return { ...s, past: [...s.past, s.project].slice(-HISTORY), future: [] };
    case 'undo': {
      const prev = s.past[s.past.length - 1];
      if (!prev) return s;
      return { ...s, project: prev, past: s.past.slice(0, -1), future: [s.project, ...s.future], dirty: true, selection: keep(s.selection, prev) };
    }
    case 'redo': {
      const next = s.future[0];
      if (!next) return s;
      return { ...s, project: next, past: [...s.past, s.project], future: s.future.slice(1), dirty: true, selection: keep(s.selection, next) };
    }
    case 'select':
      return { ...s, selection: a.selection };
    case 'load':
      // Recarregado do disco (mudança feita por fora). Guarda a versão anterior no histórico.
      return {
        ...s,
        project: a.project,
        past: [...s.past, s.project].slice(-HISTORY),
        future: [],
        dirty: false,
        selection: keep(s.selection, a.project),
      };
    case 'saved':
      // Se houve edição enquanto esta versão era gravada, a mais nova ainda precisa ser salva.
      return { ...s, dirty: s.project !== a.project };
  }
};

const listFor = (p: Project, kind: TrackKind) =>
  kind === 'overlay' ? p.overlays : kind === 'transition' ? p.transitions : kind === 'camera' ? p.camera : p.sfx;

export const cutId = (cut: { start: number }) => String(cut.start);
export const findCut = (p: Project, sel: Selection) => (sel?.kind === 'cut' ? mapCuts(p).findIndex((c) => cutId(c) === sel.id) : -1);

export const findItem = (p: Project, sel: NonNullable<Selection>) =>
  sel.kind === 'cut' ? mapCuts(p)[findCut(p, sel)] : (listFor(p, sel.kind) as { id: string }[]).find((i) => i.id === sel.id);

const keyFor = (kind: TrackKind) =>
  (kind === 'overlay' ? 'overlays' : kind === 'transition' ? 'transitions' : kind === 'camera' ? 'camera' : 'sfx') as
    | 'overlays'
    | 'transitions'
    | 'camera'
    | 'sfx';

export const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7)}`;

export const useEditorStore = (initial: Project) => {
  const [state, dispatch] = useReducer(reducer, {
    project: initial,
    past: [],
    future: [],
    selection: null,
    dirty: false,
  });

  const setProject = useCallback((project: Project, record = true) => dispatch({ type: 'set', project, record }), []);

  /** Atualiza um item de uma faixa. record=false durante arrastes (o checkpoint é feito no início). */
  const updateItem = useCallback(
    (kind: TrackKind, id: string, patch: Record<string, unknown>, record = true) => {
      const k = keyFor(kind);
      const list = (state.project[k] as { id: string }[]).map((i) => (i.id === id ? { ...i, ...patch } : i));
      dispatch({ type: 'set', project: { ...state.project, [k]: list } as Project, record });
    },
    [state.project],
  );

  const addItem = useCallback(
    (kind: TrackKind, item: { id: string } & Record<string, unknown>) => {
      const k = keyFor(kind);
      dispatch({
        type: 'set',
        project: { ...state.project, [k]: [...(state.project[k] as object[]), item] } as Project,
        record: true,
      });
      dispatch({ type: 'select', selection: { kind, id: item.id } });
    },
    [state.project],
  );

  /** Apaga o que está selecionado. Trecho de vídeo fecha o buraco; o único trecho não pode sair. */
  const removeSelected = () => {
    const sel = state.selection;
    if (!sel) return;
    if (sel.kind !== 'cut') return removeItem(sel.kind, sel.id);
    const project = removeCut(state.project, findCut(state.project, sel));
    if (!project) return;
    dispatch({ type: 'set', project, record: true });
    dispatch({ type: 'select', selection: null });
  };

  const removeItem = useCallback(
    (kind: TrackKind, id: string) => {
      const k = keyFor(kind);
      const list = (state.project[k] as { id: string }[]).filter((i) => i.id !== id);
      dispatch({ type: 'set', project: { ...state.project, [k]: list } as Project, record: true });
      dispatch({ type: 'select', selection: null });
    },
    [state.project],
  );

  return {
    ...state,
    dispatch,
    setProject,
    updateItem,
    addItem,
    removeSelected,
    select: (selection: Selection) => dispatch({ type: 'select', selection }),
    checkpoint: () => dispatch({ type: 'checkpoint' }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
  };
};

export type EditorStore = ReturnType<typeof useEditorStore>;
