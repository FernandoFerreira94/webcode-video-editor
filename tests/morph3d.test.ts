import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceIds, devices, type Rig } from '../src/library/morph3d/devices';
import { slabMesh } from '../src/library/morph3d/geometry';
import { piecesOf } from '../src/library/morph3d/render';
import { countText, screenSize } from '../src/library/morph3d/screen';
import { legAt, legsOf, poseAt, rigAt, springTo } from '../src/library/morph3d/timeline';

const pairs = deviceIds.flatMap((a) => deviceIds.map((b) => [a, b] as const));
const close = (a: number, b: number, e = 1e-6) => Math.abs(a - b) < e;

test('nas pontas do morph o objeto é exatamente o de partida e o de chegada', () => {
  for (const [a, b] of pairs) {
    for (const [p, id] of [[0, a], [1, b]] as const) {
      const rig = rigAt(a, b, p);
      for (const key of Object.keys(rig) as (keyof Rig)[]) assert.ok(close(rig[key], devices[id][key]), `${a} → ${b} em ${p}: ${key}`);
    }
  }
});

test('no meio do caminho nenhuma peça fica do avesso, some ou pula', () => {
  for (const [a, b] of pairs) {
    let before = rigAt(a, b, 0);
    for (let p = 0; p <= 1; p += 1 / 120) {
      const rig = rigAt(a, b, p);
      for (const piece of [piecesOf(rig).panel, piecesOf(rig).base]) assert.ok(piece.half.every((h) => h > 0), `${a} → ${b} em ${p}`);
      const { w, h } = screenSize(rig);
      assert.ok(w > 0.5 && h > 0.5, `tela sumiu em ${a} → ${b}`);
      for (const key of Object.keys(rig) as (keyof Rig)[]) assert.ok(Math.abs(rig[key] - before[key]) < 0.25, `${key} pula em ${a} → ${b}, p=${p.toFixed(2)}`);
      before = rig;
    }
  }
});

test('a volta começa na pose em que a ida terminou', () => {
  const legs = [
    { from: 'celular', to: 'notebook', start: 1, seconds: 1.8 },
    { from: 'notebook', to: 'celular', start: 5, seconds: 1.8 },
  ] as const;
  const at = (t: number) => poseAt({ legs: [...legs], turn: 0.45, turns: 0 }, t);
  assert.equal(legAt([...legs], 4.9).p, 1);
  assert.ok(close(at(4.9999).yaw, at(5.0001).yaw, 1e-3));
  assert.deepEqual(at(3.3).rig, at(4.9).rig);
});

test('com parada no meio, cada trecho começa parado na pose em que o anterior terminou', () => {
  const legs = legsOf(['celular', 'tablet', 'notebook', 'celular'], [1, 1.5, 9], 1.6);
  assert.deepEqual(legs.map((l) => l.start), [1, 2.6, 9], 'trecho pedido cedo demais espera o anterior acabar');
  const at = (t: number) => poseAt({ legs, turn: 0.45, turns: 0 }, t);
  for (const { start } of legs.slice(1)) {
    const [before, after] = [at(start - 1e-4), at(start + 1e-4)];
    assert.ok(close(before.yaw, after.yaw, 1e-3), `giro pula em ${start}`);
    for (const key of Object.keys(before.rig) as (keyof Rig)[]) assert.ok(close(before.rig[key], after.rig[key], 1e-2), `${key} pula em ${start}`);
  }
});

test('a mola passa do ponto, mas sai do zero e para em 1', () => {
  assert.equal(springTo(0.1, 0.1, 0.9), 0);
  assert.equal(springTo(0.9, 0.1, 0.9), 1);
  const peak = Math.max(...Array.from({ length: 200 }, (_, i) => springTo(i / 200, 0, 1)));
  assert.ok(peak > 1.005 && peak < 1.08, `pico ${peak}`);
});

test('a malha fecha: todo índice aponta para um vértice e cabe em 16 bits', () => {
  const m = slabMesh(14, 14, 7, 10);
  const count = m.vertices.length / 8;
  assert.ok(count < 65536);
  assert.ok(m.indices.every((i) => i < count));
});

test('o número conta sem perder o formato do texto', () => {
  assert.equal(countText('R$ 48.250', 1), 'R$ 48.250');
  assert.equal(countText('97%', 0.5), '49%');
  assert.equal(countText('R$ 1.234,50', 1), 'R$ 1.234,50');
  assert.equal(countText('sem número', 0.3), 'sem número');
});
