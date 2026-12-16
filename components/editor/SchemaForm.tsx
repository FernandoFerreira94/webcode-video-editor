'use client';
import React, { useEffect, useState } from 'react';
import type { z } from 'zod';
import { fieldsOf, type Field } from '../../src/library/describe';
import { fieldHint, fieldLabel, optionLabel } from './labels';
import { Icon } from './ui';

/**
 * Formulário gerado a partir do schema zod de cada componente da biblioteca.
 * Componente novo registrado no registry ganha painel de edição sem código extra.
 */
const JsonField: React.FC<{ value: unknown; onChange: (v: unknown) => void }> = ({ value, onChange }) => {
  const [text, setText] = useState(JSON.stringify(value ?? null, null, 2));
  const [bad, setBad] = useState(false);
  useEffect(() => setText(JSON.stringify(value ?? null, null, 2)), [value]);
  return (
    <textarea
      className={bad ? 'bad' : ''}
      rows={Math.min(10, text.split('\n').length + 1)}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        try {
          const v = JSON.parse(e.target.value);
          setBad(false);
          onChange(v);
        } catch {
          setBad(true);
        }
      }}
    />
  );
};

/** Lista de textos: um item por linha. */
const LinesField: React.FC<{ value: string[]; onChange: (v: string[]) => void }> = ({ value, onChange }) => (
  <textarea rows={Math.max(3, value.length + 1)} value={value.join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} />
);

const blank = (f: Field) => f.defaultValue ?? (f.kind === 'number' ? 0 : f.kind === 'boolean' ? false : '');

/** Lista de itens com vários campos (ex.: barras do gráfico). */
const RowsField: React.FC<{ fields: Field[]; value: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }> = ({ fields, value, onChange }) => (
  <>
    {value.map((row, i) => (
      <div key={i} className="list-item">
        <div className="form">
          <Fields fields={fields} value={row} onChange={(patch) => onChange(value.map((r, j) => (j === i ? { ...r, ...patch } : r)))} />
        </div>
        {/* As listas da biblioteca pedem pelo menos um item. */}
        <button className="ib" onClick={() => onChange(value.filter((_, j) => j !== i))} disabled={value.length < 2} aria-label={`Tirar item ${i + 1}`} title="Tirar">
          <Icon name="lixo" />
        </button>
      </div>
    ))}
    <button onClick={() => onChange([...value, Object.fromEntries(fields.map((f) => [f.key, blank(f)]))])}>Adicionar</button>
  </>
);

type FieldsProps = { fields: Field[]; value: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void };

const Fields: React.FC<FieldsProps> = ({ fields, value, onChange }) => (
  <>
    {fields.map((f) => {
      const v = value[f.key] ?? f.defaultValue;
      const hint = fieldHint(f.key, f.description);
      // Com vários controles dentro, um <label> mandaria o clique sempre para o primeiro.
      const Box = Array.isArray(f.item) ? 'div' : 'label';
      return (
        <Box key={f.key} className={`field ${f.kind}`}>
          <span className="field-name">{fieldLabel(f.key)}</span>
          {f.kind === 'string' && f.key.endsWith('Color') ? (
            // Vazio = cor original; o seletor do navegador não aceita vazio, por isso o botão à parte.
            <span className="color-field">
              <input type="color" value={String(v || '#ffffff')} onChange={(e) => onChange({ [f.key]: e.target.value })} />
              <button type="button" onClick={() => onChange({ [f.key]: '' })} disabled={!v}>
                Original
              </button>
            </span>
          ) : f.kind === 'string' ? (
            <input type="text" value={String(v ?? '')} onChange={(e) => onChange({ [f.key]: e.target.value })} />
          ) : f.kind === 'number' ? (
            <input
              type="number"
              step="any"
              value={v === undefined ? '' : Number(v)}
              onChange={(e) => e.target.value !== '' && onChange({ [f.key]: Number(e.target.value) })}
            />
          ) : f.kind === 'boolean' ? (
            <input type="checkbox" checked={Boolean(v)} onChange={(e) => onChange({ [f.key]: e.target.checked })} />
          ) : f.kind === 'enum' ? (
            <select value={String(v ?? '')} onChange={(e) => onChange({ [f.key]: e.target.value })}>
              {f.options!.map((o) => (
                <option key={o} value={o}>
                  {optionLabel(o)}
                </option>
              ))}
            </select>
          ) : f.item === 'text' ? (
            <LinesField value={Array.isArray(v) ? (v as string[]) : []} onChange={(nv) => onChange({ [f.key]: nv })} />
          ) : f.item ? (
            <RowsField fields={f.item} value={Array.isArray(v) ? v : []} onChange={(nv) => onChange({ [f.key]: nv })} />
          ) : (
            <JsonField value={v} onChange={(nv) => onChange({ [f.key]: nv })} />
          )}
          {f.item === 'text' ? <span className="field-hint">Um item por linha</span> : null}
          {hint ? <span className="field-hint">{hint}</span> : null}
        </Box>
      );
    })}
  </>
);

export const SchemaForm: React.FC<{
  schema: z.ZodTypeAny;
  value: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
}> = ({ schema, value, onChange }) => (
  <div className="form">
    <Fields fields={fieldsOf(schema)} value={value} onChange={onChange} />
  </div>
);
