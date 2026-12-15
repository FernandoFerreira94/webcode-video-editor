'use client';
import React from 'react';
import { overlays } from '../../src/library/registry';
import { transitions } from '../../src/library/transitions';
import { cameraMoves } from '../../src/library/camera';
import { presets } from '../../src/library/core/tokens';
import { findCut, findItem, newId, type EditorStore } from './store';
import { SchemaForm } from './SchemaForm';
import { mapCuts } from '../../src/project/time';
import { ORIGINAL, resizeAround, type Place } from '../../src/project/place';
import { Icon, friendly, soundName } from './ui';

const num = (v: string) => Math.round(Number(v) * 1000) / 1000;

const TimeField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <label className="field number">
    <span className="field-name">{label}</span>
    <input type="number" step={0.05} value={value} onChange={(e) => e.target.value !== '' && onChange(num(e.target.value))} />
  </label>
);

const POSITIONS = [
  ['top', 'Topo'],
  ['center', 'Centro'],
  ['bottom', 'Base'],
] as const;

const CAPTION_STYLES = [
  ['padrao', 'Padrão'],
  ['karaoke', 'Karaokê'],
] as const;

/** Ajustes da legenda do vídeo inteiro (aba Legenda da biblioteca). */
export const CaptionsForm: React.FC<{ store: EditorStore }> = ({ store }) => {
  const { project } = store;
  const c = project.captions;
  const set = (patch: Partial<typeof c>) => store.setProject({ ...project, captions: { ...c, ...patch } });
  return (
    <div className="form">
      <label className="field boolean">
        <span className="field-name">Mostrar legenda</span>
        <input type="checkbox" checked={c.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
      </label>
      <div className="field">
        <span className="field-name">Posição</span>
        <div className="seg" role="group" aria-label="Posição da legenda">
          {POSITIONS.map(([value, label]) => (
            <button key={value} className={c.position === value ? 'on' : ''} aria-pressed={c.position === value} onClick={() => set({ position: value })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-name">Efeito</span>
        <div className="seg" role="group" aria-label="Efeito da legenda">
          {CAPTION_STYLES.map(([value, label]) => (
            <button key={value} className={c.style === value ? 'on' : ''} aria-pressed={c.style === value} onClick={() => set({ style: value })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="field number">
        <span className="field-name">Palavras por vez</span>
        <input type="number" min={1} max={8} value={c.maxWords} onChange={(e) => set({ maxWords: Number(e.target.value) || 1 })} />
      </label>
      <label className="field boolean">
        <span className="field-name">Tudo em maiúsculas</span>
        <input type="checkbox" checked={c.uppercase} onChange={(e) => set({ uppercase: e.target.checked })} />
      </label>
    </div>
  );
};

const PercentField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <label className="field number">
    <span className="field-name">{label}</span>
    <input type="number" step={1} value={Math.round(value * 100)} onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value) / 100)} />
  </label>
);

const limit = (v: number) => Math.min(2, Math.max(-2, v));

/** Lugar e tamanho em números; o jeito principal é arrastar direto no vídeo. */
const PlaceForm: React.FC<{ place: Place; onChange: (p: Place | undefined) => void }> = ({ place, onChange }) => (
  <div className="form">
    <div className="row3">
      <PercentField label="Lado (%)" value={place.x} onChange={(x) => onChange({ ...place, x: limit(x) })} />
      <PercentField label="Altura (%)" value={place.y} onChange={(y) => onChange({ ...place, y: limit(y) })} />
      <PercentField label="Tamanho (%)" value={place.scale} onChange={(s) => onChange(resizeAround(place, { x: 0.5 + place.x, y: 0.5 + place.y }, s))} />
    </div>
    <button onClick={() => onChange(undefined)} disabled={!place.x && !place.y && place.scale === 1}>
      Voltar ao lugar original
    </button>
  </div>
);

const STYLE_NAMES: Record<string, string> = { webcode: 'WebCode (escuro)', clean: 'Limpo (claro)', anuncio: 'Anúncio (verde-limão)' };

/** Painel da direita: edita o elemento selecionado, ou o projeto quando nada está selecionado. */
export const Inspector: React.FC<{ store: EditorStore; time: number; onRemove: () => void }> = ({ store, time, onRemove }) => {
  const { project, selection } = store;

  if (!selection) {
    return (
      <aside className="inspector">
        <h2>Vídeo</h2>
        <div className="form">
          <label className="field string">
            <span className="field-name">Título</span>
            <input value={project.meta.title} onChange={(e) => store.setProject({ ...project, meta: { ...project.meta, title: e.target.value } })} />
          </label>
          <label className="field enum">
            <span className="field-name">Estilo</span>
            <select value={project.style.preset} onChange={(e) => store.setProject({ ...project, style: { ...project.style, preset: e.target.value } })}>
              {Object.keys(presets).map((p) => (
                <option key={p} value={p}>
                  {STYLE_NAMES[p] ?? p}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="hint">Clique numa animação no vídeo para arrastar, ou num bloco da linha do tempo para ajustar. Espaço toca e pausa, C corta o vídeo no cursor, Delete apaga, Ctrl+Z desfaz.</p>
      </aside>
    );
  }

  if (selection.kind === 'cut') {
    const cuts = mapCuts(project);
    const cut = cuts[findCut(project, selection)];
    if (!cut) return <aside className="inspector" />;
    return (
      <aside className="inspector">
        <h2>Trecho do vídeo</h2>
        <p className="hint">
          Dura {(cut.outEnd - cut.outStart).toFixed(1).replace('.', ',')} s. Ao apagar, o que vem depois é puxado para fechar o espaço, e as animações e os sons que estão só dentro dele saem junto.
        </p>
        <button className="danger" onClick={onRemove} disabled={cuts.length < 2}>
          <Icon name="lixo" />
          Apagar trecho
        </button>
        {cuts.length < 2 ? <p className="hint">Este é o único trecho. Use &quot;Cortar aqui&quot; para dividir o vídeo antes de apagar.</p> : null}
      </aside>
    );
  }
  const kind = selection.kind;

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

  const update = (patch: Record<string, unknown>) => store.updateItem(kind, selection.id, patch);
  const updateProps = (patch: Record<string, unknown>) => update({ props: { ...item.props, ...patch } });

  const duplicate = () => {
    const copy = structuredClone(item);
    copy.id = newId(selection.kind.slice(0, 1));
    if ('start' in copy) {
      const len = copy.end - copy.start;
      copy.start = time;
      copy.end = time + len;
    } else copy.at = time;
    store.addItem(kind, copy);
  };

  return (
    <aside className="inspector">
      <div className="insp-head">
        <h2>{item.type ? friendly(item.type) : soundName(item.src)}</h2>
        <button className="ib" onClick={duplicate} aria-label="Duplicar no cursor" title="Duplicar no cursor">
          <Icon name="copia" />
        </button>
        <button className="ib" onClick={onRemove} aria-label="Apagar" title="Apagar (Delete)">
          <Icon name="lixo" />
        </button>
      </div>
      {def?.description ? <p className="hint">{def.description}</p> : null}

      <div className="form">
        {'start' in item ? (
          <div className="row2">
            <TimeField label="Começa em (s)" value={item.start} onChange={(v) => update({ start: Math.max(0, v), end: Math.max(0, v) + (item.end - item.start) })} />
            <TimeField label="Fica na tela (s)" value={num(String(item.end - item.start))} onChange={(v) => update({ end: item.start + Math.max(0.05, v) })} />
          </div>
        ) : (
          <div className="row2">
            <TimeField label="Entra em (s)" value={item.at} onChange={(v) => update({ at: v })} />
            {selection.kind === 'transition' ? (
              <TimeField label="Dura (s)" value={item.duration} onChange={(v) => update({ duration: Math.max(0.05, v) })} />
            ) : (
              <TimeField label="Volume (0 a 1)" value={item.volume} onChange={(v) => update({ volume: Math.min(1, Math.max(0, v)) })} />
            )}
          </div>
        )}
      </div>

      {selection.kind === 'overlay' ? <PlaceForm place={item.place ?? ORIGINAL} onChange={(place) => update({ place })} /> : null}

      {def ? (
        <SchemaForm schema={def.schema} value={item.props ?? {}} onChange={updateProps} />
      ) : selection.kind === 'sfx' ? (
        <div className="form">
          <label className="field string">
            <span className="field-name">Arquivo de som</span>
            <input value={item.src} onChange={(e) => update({ src: e.target.value })} />
          </label>
        </div>
      ) : (
        <p className="hint warn">O tipo &quot;{item.type}&quot; não existe na biblioteca.</p>
      )}
      <p className="hint">
        Referência para correções: <code>{item.id}</code>
      </p>
    </aside>
  );
};
