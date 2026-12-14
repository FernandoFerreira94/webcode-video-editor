import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reducer } from '../components/editor/store';
import { projectSchema } from '../src/project/schema';
import demo from '../projects/demo/project.json';

const base = projectSchema.parse(demo);
const withTitle = (title: string) => ({ ...base, meta: { ...base.meta, title } });
const initial = { project: base, past: [], future: [], selection: null, dirty: false };

test('salvar a versão atual deixa o projeto limpo', () => {
  const a = withTitle('A');
  const edited = reducer(initial, { type: 'set', project: a, record: true });
  assert.equal(reducer(edited, { type: 'saved', project: a }).dirty, false);
});

test('edição feita durante o salvamento continua pendente', () => {
  const a = withTitle('A');
  const b = withTitle('B');
  let s = reducer(initial, { type: 'set', project: a, record: true });
  s = reducer(s, { type: 'set', project: b, record: true }); // chega enquanto A ainda está sendo gravado
  s = reducer(s, { type: 'saved', project: a });
  assert.equal(s.dirty, true);
  assert.equal(s.project.meta.title, 'B');
});
