import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropStrips } from '../src/library/liquid/LiquidFilter';
import { lensAt, splitDrops, stretch } from '../src/library/liquid/shape';
import { away, flow, settle } from '../src/library/transitions/warp/motion';
import { bendTransitions, liquidTransitions } from '../src/library/transitions/warp';

test('a lente está em cima do ponto na hora marcada, mesmo com paradas coladas', () => {
  const stops = [{ x: 0.2, y: 0.3, at: 0 }, { x: 0.7, y: 0.6, at: 1.5 }, { x: 0.3, y: 0.8, at: 1.7 }];
  for (const s of stops) {
    const p = lensAt(stops, s.at, 0.7);
    assert.ok(Math.hypot(p.x - s.x, p.y - s.y) < 1e-9, `parada em ${s.at}`);
  }
  assert.deepEqual(lensAt(stops, 99, 0.7), { x: 0.3, y: 0.8 });
});

test('a gota que estica guarda a área', () => {
  for (const v of [[0, 0], [90, 0], [0, 400], [30, 30]]) {
    const { sx, sy } = stretch(v[0], v[1]);
    assert.ok(Math.abs(sx * sy - 1) < 1e-9);
  }
});

test('a gota única vira pílulas separadas, sem encostar no fim e sem sair da caixa', () => {
  const box = { width: 800, pill: 150, gap: 40, seed: 600 };
  for (const n of [2, 3, 5]) {
    const start = splitDrops(n, 0, box);
    assert.ok(start.every((d) => Math.abs(d.y - start[0].y) < 1e-9 && d.w === 600));
    const end = splitDrops(n, 1, box);
    end.slice(1).forEach((d, i) => assert.ok(Math.abs(d.y - (end[i].y + 190)) < 1e-9));
    assert.ok(Math.abs(end[0].y) < 1e-9 && end.every((d) => d.x === 0 && d.w === 800));
  }
});

test('as faixas ficam dentro da gota, sem buraco entre elas', () => {
  const strips = dropStrips({ x: 10, y: 20, w: 300, h: 200, r: 100 }).sort((a, b) => a.y - b.y);
  let y = 20;
  for (const s of strips) {
    assert.ok(Math.abs(s.y - y) < 1e-6 && s.x >= 10 && s.x + s.w <= 310 + 1e-9);
    y = s.y + s.h;
  }
  assert.ok(Math.abs(y - 220) < 1e-6);
  assert.deepEqual(dropStrips({ x: 0, y: 0, w: 0, h: 50, r: 9 }), []);
});

test('vidro e 3D: o tempo começa e termina parado, sem pulo', () => {
  for (const f of [flow, settle]) {
    assert.equal(f(0), 0);
    assert.ok(Math.abs(f(1) - 1) < 1e-9);
    for (let p = 0.02; p <= 1; p += 0.02) assert.ok(Math.abs(f(p) - f(p - 0.02)) < 0.08);
  }
  assert.equal(away(0), 0);
  assert.equal(away(1), 0);
});

test('vidro e 3D: toda transição desenha as duas cenas e dura o que o ritmo aceita', () => {
  const all = Object.entries({ ...liquidTransitions, ...bendTransitions });
  assert.equal(all.length, 12);
  for (const [name, def] of all) {
    assert.ok(def.Scenes, name);
    assert.ok(def.defaultDuration! >= 0.8 && def.defaultDuration! <= 1.4, name);
  }
});
