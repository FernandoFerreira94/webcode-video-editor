import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldLabel, optionLabel } from '../components/editor/labels';
import { friendly } from '../components/editor/ui';
import { cameraMoves } from '../src/library/camera';
import { fieldsOf, type Field } from '../src/library/describe';
import { overlays } from '../src/library/registry';
import { transitions } from '../src/library/transitions';

test('todo campo e opção da biblioteca tem nome em português', () => {
  const missing = new Set<string>();
  const check = (fields: Field[]) =>
    fields.forEach((f) => {
      if (fieldLabel(f.key) === f.key) missing.add(f.key);
      f.options?.forEach((o) => optionLabel(o) === o && missing.add(`${f.key}=${o}`));
      if (Array.isArray(f.item)) check(f.item);
    });
  for (const library of [overlays, transitions, cameraMoves]) Object.values(library).forEach((d) => check(fieldsOf(d.schema)));
  assert.deepEqual([...missing], []);
});

test('todo card da biblioteca tem nome em português', () => {
  const types = [overlays, transitions, cameraMoves].flatMap((library) => Object.keys(library));
  assert.deepEqual(types.filter((type) => friendly(type) === type), []);
});
