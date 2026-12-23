import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approve, reviewState } from '../src/project/review';
import { projectSchema } from '../src/project/schema';

const NOW = '2026-12-23T12:00:00.000Z';
const overlay = { id: 'o', type: 'text', start: 0, end: 2, props: { text: 'Oi', style: 'limpo' } };
const make = (statuses: string[]) =>
  projectSchema.parse({ overlays: [overlay], notes: statuses.map((status, i) => ({ id: `n${i}`, start: 0, text: 'x', status })) });

test('nota sem resposta impede a aprovação', () => {
  for (const status of ['draft', 'sent']) {
    assert.equal(reviewState(make([status, 'applied'])), 'pendente');
    assert.throws(() => approve(make([status]), NOW), /sem resposta/);
  }
});

test('aprovar aceita as respostas do Claude e vale depois de salvar e abrir de novo', () => {
  assert.equal(reviewState(make(['applied'])), 'conferir');
  const approved = approve(make(['applied', 'rejected']), NOW);
  assert.ok(approved.notes.every((n) => n.status === 'approved'));
  assert.equal(reviewState(approved), 'aprovado');
  assert.equal(reviewState(projectSchema.parse(JSON.parse(JSON.stringify(approved)))), 'aprovado');
});

test('mudar o vídeo derruba a aprovação; trocar só a ordem dos campos, não', () => {
  const approved = approve(make([]), NOW);
  const moved = { ...approved, overlays: [{ ...approved.overlays[0], end: 3 }] };
  assert.equal(reviewState(moved), 'mudou');
  const reordered = { ...approved, overlays: [{ ...approved.overlays[0], props: { style: 'limpo', text: 'Oi' } }] };
  assert.equal(reviewState(reordered), 'aprovado');
});
