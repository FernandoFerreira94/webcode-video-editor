'use client';
import React, { useEffect, useState } from 'react';
import type { z } from 'zod';
import { fieldsOf } from '../../src/library/describe';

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

export const SchemaForm: React.FC<{
  schema: z.ZodTypeAny;
  value: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
}> = ({ schema, value, onChange }) => (
  <div className="form">
    {fieldsOf(schema).map((f) => {
      const v = value[f.key] ?? f.defaultValue;
      return (
        <label key={f.key} className={`field ${f.kind}`}>
          <span className="field-name">{f.key}</span>
          {f.kind === 'string' ? (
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
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <JsonField value={v} onChange={(nv) => onChange({ [f.key]: nv })} />
          )}
          {f.description ? <span className="field-hint">{f.description}</span> : null}
        </label>
      );
    })}
  </div>
);
