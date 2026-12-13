'use client';
import React from 'react';
import { overlays } from '../../src/library/registry';
import { transitions } from '../../src/library/transitions';
import { cameraMoves } from '../../src/library/camera';
import { presets } from '../../src/library/core/tokens';
import { findItem, newId, type EditorStore } from './store';
import { SchemaForm } from './SchemaForm';
import { VoicePanel } from './VoicePanel';

const num = (v: string) => Math.round(Number(v) * 1000) / 1000;

const TimeField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <label className="field number">
    <span className="field-name">{label}</span>
    <input type="number" step={0.05} value={value} onChange={(e) => e.target.value !== '' && onChange(num(e.target.value))} />
  </label>
);

/** Painel da direita: edita o elemento selecionado, ou o projeto quando nada está selecionado. */
export const Inspector: React.FC<{ store: EditorStore; time: number; name: string }> = ({ store, time, name }) => {
  const { project, selection } = store;

  if (!selection) {
    const c = project.captions;
    const setCaptions = (patch: Partial<typeof c>) => store.setProject({ ...project, captions: { ...c, ...patch } });
    return (
      <aside className="inspector">
        <h3>Projeto</h3>
        <div className="form">
          <label className="field string">
            <span className="field-name">título</span>
            <input value={project.meta.title} onChange={(e) => store.setProject({ ...project, meta: { ...project.meta, title: e.target.value } })} />
          </label>
          <label className="field enum">
            <span className="field-name">estilo</span>
            <select value={project.style.preset} onChange={(e) => store.setProject({ ...project, style: { ...project.style, preset: e.target.value } })}>
              {Object.keys(presets).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        <h3>Legenda</h3>
        <div className="form">
          <label className="field boolean">
            <span className="field-name">ativa</span>
            <input type="checkbox" checked={c.enabled} onChange={(e) => setCaptions({ enabled: e.target.checked })} />
          </label>
          <label className="field enum">
            <span className="field-name">posição</span>
            <select value={c.position} onChange={(e) => setCaptions({ position: e.target.value as typeof c.position })}>
              {['bottom', 'center', 'top'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="field number">
            <span className="field-name">palavras por bloco</span>
            <input type="number" min={1} max={8} value={c.maxWords} onChange={(e) => setCaptions({ maxWords: Number(e.target.value) || 1 })} />
          </label>
          <label className="field boolean">
            <span className="field-name">caixa alta</span>
            <input type="checkbox" checked={c.uppercase} onChange={(e) => setCaptions({ uppercase: e.target.checked })} />
          </label>
        </div>
        <h3>Voz</h3>
        <VoicePanel store={store} name={name} />
        <p className="hint">Clique num bloco da timeline para editar. Espaço toca/pausa, Delete apaga, Ctrl+Z desfaz.</p>
      </aside>
    );
  }

  const item = findItem(project, selection) as any;
  if (!item) return <aside className="inspector" />;

  const def =
    selection.kind === 'overlay'
      ? overlays[item.type]
      : selection.kind === 'transition'
        ? transitions[item.type]
        : selection.kind === 'camera'
          ? cameraMoves[item.type]
          : undefined;

  const update = (patch: Record<string, unknown>) => store.updateItem(selection.kind, selection.id, patch);
  const updateProps = (patch: Record<string, unknown>) => update({ props: { ...item.props, ...patch } });

  const duplicate = () => {
    const copy = structuredClone(item);
    copy.id = newId(selection.kind.slice(0, 1));
    if ('start' in copy) {
      const len = copy.end - copy.start;
      copy.start = time;
      copy.end = time + len;
    } else copy.at = time;
    store.addItem(selection.kind, copy);
  };

  return (
    <aside className="inspector">
      <div className="insp-head">
        <span className="badge">{selection.kind === 'overlay' ? 'motion' : selection.kind === 'transition' ? 'transição' : selection.kind === 'camera' ? 'câmera' : 'som'}</span>
        <h3>{item.type ?? item.src}</h3>
        <code>{item.id}</code>
      </div>
      {def?.description ? <p className="hint">{def.description}</p> : null}

      <div className="form">
        {'start' in item ? (
          <div className="row2">
            <TimeField label="início (s)" value={item.start} onChange={(v) => update({ start: Math.min(v, item.end - 0.05) })} />
            <TimeField label="fim (s)" value={item.end} onChange={(v) => update({ end: Math.max(v, item.start + 0.05) })} />
          </div>
        ) : (
          <div className="row2">
            <TimeField label="em (s)" value={item.at} onChange={(v) => update({ at: v })} />
            {selection.kind === 'transition' ? (
              <TimeField label="duração (s)" value={item.duration} onChange={(v) => update({ duration: Math.max(0.05, v) })} />
            ) : (
              <TimeField label="volume" value={item.volume} onChange={(v) => update({ volume: Math.min(1, Math.max(0, v)) })} />
            )}
          </div>
        )}
      </div>

      {def ? (
        <>
          <h4>Propriedades</h4>
          <SchemaForm schema={def.schema} value={item.props ?? {}} onChange={updateProps} />
        </>
      ) : selection.kind === 'sfx' ? (
        <div className="form">
          <label className="field string">
            <span className="field-name">arquivo (em public/)</span>
            <input value={item.src} onChange={(e) => update({ src: e.target.value })} />
          </label>
        </div>
      ) : (
        <p className="hint warn">Tipo &quot;{item.type}&quot; não existe na biblioteca.</p>
      )}

      <div className="insp-actions">
        <button onClick={duplicate}>Duplicar no cursor</button>
        <button className="danger" onClick={() => store.removeItem(selection.kind, selection.id)}>
          Apagar
        </button>
      </div>
    </aside>
  );
};
