'use client';
import { useCallback, useReducer } from 'react';
import type { Project } from '../../src/project/schema';

export type TrackKind = 'overlay' | 'transition' | 'camera' | 'sfx';
export type Selection = { kind: TrackKind; id: string } | null;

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
      return { ...s, project: prev, past: s.past.slice(0, -1), future: [s.project, ...s.future], dirty: true };
    }
    case 'redo': {
      const next = s.future[0];
      if (!next) return s;
      return { ...s, project: next, past: [...s.past, s.project], future: s.future.slice(1), dirty: true };
    }
    case 'select':
      return { ...s, selection: a.selection };
    case 'load': {
      // Recarregado do disco (mudança feita por fora). Guarda a versão anterior no histórico.
      const stillExists = s.selection && findItem(a.project, s.selection);
      return {
        ...s,
        project: a.project,
        past: [...s.past, s.project].slice(-HISTORY),
        future: [],
        dirty: false,
        selection: stillExists ? s.selection : null,
      };
    }
    case 'saved':
      // Se houve edição enquanto esta versão era gravada, a mais nova ainda precisa ser salva.
      return { ...s, dirty: s.project !== a.project };
  }
};

const listFor = (p: Project, kind: TrackKind) =>
  kind === 'overlay' ? p.overlays : kind === 'transition' ? p.transitions : kind === 'camera' ? p.camera : p.sfx;

export const findItem = (p: Project, sel: NonNullable<Selection>) =>
  (listFor(p, sel.kind) as { id: string }[]).find((i) => i.id === sel.id);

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
    removeItem,
    select: (selection: Selection) => dispatch({ type: 'select', selection }),
    checkpoint: () => dispatch({ type: 'checkpoint' }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
  };
};

export type EditorStore = ReturnType<typeof useEditorStore>;
