'use client';
import React, { useState } from 'react';
import type { Note } from '../../src/project/schema';
import { approve, reviewState } from '../../src/project/review';
import { findItem, newId, type EditorStore } from './store';

const STATUS = {
  draft: { label: 'rascunho', cls: 'draft' },
  sent: { label: 'enviada, aguardando o Claude', cls: 'sent' },
  applied: { label: 'aplicada, falta você conferir', cls: 'applied' },
  rejected: { label: 'recusada', cls: 'rejected' },
  approved: { label: 'aprovada', cls: 'approved' },
} as const;

/** O que a revisão diz em cada estado, embaixo do botão de aprovar. */
const REVIEW = {
  pendente: 'Há notas sem resposta. Envie ou apague antes de aprovar.',
  conferir: 'Confira as respostas do Claude. Aprovar o vídeo aprova todas.',
  pronto: 'Nenhuma nota em aberto.',
  aprovado: 'Esta versão está aprovada.',
  mudou: 'O vídeo mudou depois da aprovação. Assista e aprove de novo.',
} as const;

type Props = {
  store: EditorStore;
  name: string;
  time: number;
  onSeek: (s: number) => void;
  pickPoint: (cb: (p: { x: number; y: number }) => void) => void;
};

/**
 * Notas de correção: você marca o que quer mudar no momento certo do vídeo,
 * junta uma lista e envia tudo de uma vez para o Claude aplicar.
 */
export const NotesPanel: React.FC<Props> = ({ store, name, time, onSeek, pickPoint }) => {
  const { project } = store;
  // Trecho de vídeo não tem id no projeto, então não serve de referência para a correção.
  const selection = store.selection?.kind === 'cut' ? null : store.selection;
  const [linkSelection, setLinkSelection] = useState(true);
  const [applyMsg, setApplyMsg] = useState<string | null>(null);
  const notes = [...project.notes].sort((a, b) => a.start - b.start);
  const review = reviewState(project);
  const drafts = notes.filter((n) => n.status === 'draft');

  const setNotes = (next: Note[]) => store.setProject({ ...project, notes: next });
  const patch = (id: string, p: Partial<Note>) => setNotes(project.notes.map((n) => (n.id === id ? { ...n, ...p } : n)));

  const add = (point?: { x: number; y: number }) => {
    const note: Note = {
      id: newId('n'),
      start: Math.round(time * 100) / 100,
      text: '',
      status: 'draft',
      createdAt: new Date().toISOString(),
      ...(linkSelection && selection ? { elementId: selection.id } : {}),
      ...(point ? { point } : {}),
    };
    setNotes([...project.notes, note]);
    setTimeout(() => document.getElementById(`note-${note.id}`)?.focus(), 30);
  };

  const sendAll = async () => {
    const empty = drafts.filter((n) => !n.text.trim());
    if (empty.length) {
      setApplyMsg('Escreva o texto de todas as notas antes de enviar.');
      return;
    }
    setNotes(project.notes.map((n) => (n.status === 'draft' ? { ...n, status: 'sent' } : n)));
    // Opcional: dispara o Claude Code sozinho (precisa de CLAUDE_AUTOAPPLY=1 no .env.local)
    try {
      await new Promise((r) => setTimeout(r, 1200)); // deixa o salvamento automático gravar antes
      const res = await fetch(`/api/projects/${name}/apply`, { method: 'POST' });
      const body = await res.json();
      setApplyMsg(
        body.started
          ? 'Notas enviadas. O Claude já está aplicando; o vídeo atualiza aqui sozinho.'
          : `Notas enviadas. No Claude Code, peça: "${body.prompt}"`,
      );
    } catch {
      setApplyMsg(`Notas enviadas. No Claude Code, peça: "aplica as notas enviadas do projeto ${name}"`);
    }
  };

  return (
    <div className="notes">
      <div className="notes-add">
        <div className="row2">
          <button id="add-note-btn" className="primary" onClick={() => add()}>
            + Nota em {time.toFixed(2)}s
          </button>
          <button onClick={() => pickPoint((p) => add(p))} title="Clique no vídeo para marcar o lugar">
            + Nota com ponto
          </button>
        </div>
        <label className="field boolean">
          <span className="field-name">
            Ligar ao elemento selecionado{selection ? ` (${selection.id})` : ''}
          </span>
          <input type="checkbox" checked={linkSelection} onChange={(e) => setLinkSelection(e.target.checked)} />
        </label>
      </div>

      <ul className="note-list">
        {notes.map((n) => {
          const el = n.elementId ? findItem(project, { kind: 'overlay', id: n.elementId }) ?? findItem(project, { kind: 'transition', id: n.elementId }) ?? findItem(project, { kind: 'camera', id: n.elementId }) : null;
          const editable = n.status === 'draft';
          return (
            <li key={n.id} className={`note ${STATUS[n.status].cls}`}>
              <div className="note-head">
                <button className="link" onClick={() => onSeek(n.start)}>
                  {n.start.toFixed(2)}s
                </button>
                <span className={`chip ${STATUS[n.status].cls}`}>{STATUS[n.status].label}</span>
                {n.elementId ? <code title={el ? '' : 'elemento não existe mais'}>{n.elementId}</code> : null}
                {n.point ? <span className="pin-icon" title={`x ${n.point.x.toFixed(2)} · y ${n.point.y.toFixed(2)}`}>◎</span> : null}
              </div>
              {editable ? (
                <textarea
                  id={`note-${n.id}`}
                  rows={2}
                  placeholder="O que você quer mudar aqui?"
                  value={n.text}
                  onChange={(e) => patch(n.id, { text: e.target.value })}
                />
              ) : (
                <p className="note-text">{n.text}</p>
              )}
              {n.resolution ? <p className="note-res">Claude: {n.resolution}</p> : null}
              <div className="note-actions">
                {n.status === 'applied' || n.status === 'rejected' ? (
                  <button onClick={() => patch(n.id, { status: 'approved' })}>Aprovar</button>
                ) : null}
                {n.status !== 'draft' ? (
                  <button onClick={() => patch(n.id, { status: 'draft', resolution: undefined })}>Reabrir</button>
                ) : null}
                <button className="danger" onClick={() => setNotes(project.notes.filter((x) => x.id !== n.id))}>
                  Apagar
                </button>
              </div>
            </li>
          );
        })}
        {notes.length === 0 ? <li className="hint">Nenhuma nota. Pause onde quer uma mudança e clique em + Nota (atalho N).</li> : null}
      </ul>

      <div className="notes-send">
        <button className="primary" disabled={!drafts.length} onClick={sendAll}>
          Enviar {drafts.length} {drafts.length === 1 ? 'nota' : 'notas'} para o Claude
        </button>
        {applyMsg ? <p className="hint">{applyMsg}</p> : null}
        <button disabled={review === 'pendente' || review === 'aprovado'} onClick={() => store.setProject(approve(project, new Date().toISOString()))}>
          {review === 'aprovado' ? 'Vídeo aprovado' : 'Aprovar vídeo'}
        </button>
        <p className={`hint review-${review}`}>{REVIEW[review]}</p>
      </div>
    </div>
  );
};
