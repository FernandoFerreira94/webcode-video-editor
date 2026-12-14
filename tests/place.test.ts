import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveBy, resizeAround } from '../src/project/place';

// Onde o centro do elemento aparece, dado o lugar natural dele no componente.
const shown = (natural: number, offset: number, scale: number) => 0.5 + offset + scale * (natural - 0.5);

test('redimensionar mantém o centro do elemento parado', () => {
  const from = { x: 0.1, y: -0.2, scale: 1.5 };
  const center = { x: shown(0.5, from.x, from.scale), y: shown(0.2, from.y, from.scale) };
  const to = resizeAround(from, center, 3);
  assert.ok(Math.abs(shown(0.5, to.x, to.scale) - center.x) < 1e-3);
  assert.ok(Math.abs(shown(0.2, to.y, to.scale) - center.y) < 1e-3);
});

test('arrastar move, gruda no meio e não deixa sair da tela', () => {
  const p = { x: 0, y: 0, scale: 1 };
  assert.deepEqual(moveBy(p, { x: 0.5, y: 0.2 }, 0.2, 0.1).place, { x: 0.2, y: 0.1, scale: 1 });
  const m = moveBy(p, { x: 0.3, y: 0.2 }, 0.195, 0);
  assert.equal(m.snapX, true);
  assert.equal(m.place.x, 0.2);
  assert.equal(moveBy(p, { x: 0.5, y: 0.2 }, 0, 5).place.y, 0.8);
});
