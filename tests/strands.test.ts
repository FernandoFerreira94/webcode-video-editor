import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layerTransitions } from '../src/library/transitions/layers';
import { blockTriangles, FLOATS } from '../src/library/transitions/layers/blocks';
import { elasticStrands, genieStrands, SAMPLES, smearStrands, spaghettiStrands, strandTable, type Strand } from '../src/library/transitions/layers/strands';
import { readTiles } from '../src/library/transitions/layers/tiles';

const [W, H] = [1080, 1920];

/** Todo ponto do fio que aparece na tela está onde estava na cena, sem afinar nem ganhar relevo. */
const assertStill = (strands: Strand[], start: number, length: number, name: string) => {
  for (const { center, half, points } of strands)
    for (const p of points) {
      if (p.to < 0 || p.to > length) continue;
      assert.ok(Math.abs(p.from - start - p.to) < 0.51, `${name}: o ponto ${p.from} ficou em ${p.to}`);
      assert.ok(Math.abs(p.center - center) < 1e-6 && Math.abs(p.half - half) < 1e-6 && p.relief < 1e-6, `${name}: fio torto ou fino em repouso`);
    }
};

test('nas pontas da transição os fios estão exatamente no lugar da tela', () => {
  assertStill(spaghettiStrands(0, 90, 1100, 0.9), 0, 1100, 'espaguete');
  assertStill(genieStrands(0, 11, H, W, 540, 1700), 0, H, 'gênio');
  assertStill(elasticStrands(0, 26, H, W, 1), 0, H, 'elástico, começo');
  assertStill(elasticStrands(1, 26, H, W, 1), H, H, 'elástico, fim');
  assertStill(smearStrands(0, 'before', 200, W, H, 0.95), 0, W, 'riscos, começo');
  assertStill(smearStrands(1, 'after', 200, W, H, 0.95), 0, W, 'riscos, fim');
});

test('o fio nunca dobra sobre si mesmo: a ordem dos pontos se mantém', () => {
  for (let p = 0; p <= 1.0001; p += 0.02) {
    const all = {
      espaguete: spaghettiStrands(p, 60, 1100, 0.9),
      genio: genieStrands(p, 11, H, W, 540, 1700),
      elastico: elasticStrands(p, 26, H, W, 1),
      elasticoForte: elasticStrands(p, 26, H, W, 1.6),
      riscos: smearStrands(p, 'before', 60, W, H, 0.95),
    };
    for (const [name, strands] of Object.entries(all))
      for (const { points } of strands)
        for (let k = 1; k < points.length; k++) assert.ok(points[k].to >= points[k - 1].to - 1e-6, `${name} dobra em p=${p.toFixed(2)}: ${points[k - 1].to} → ${points[k].to}`);
  }
});

test('no meio do espaguete tudo foi engolido e quem está perto caiu primeiro', () => {
  for (const { points } of spaghettiStrands(1, 40, 1000, 1)) assert.ok(points.every((p) => Math.abs(p.to) < 1e-6));
  const [strand] = spaghettiStrands(0.5, 40, 1000, 1);
  const eaten = (k: number) => 1 - strand.points[k].to / strand.points[k].from;
  assert.ok(eaten(8) > eaten(30) + 0.1);
});

test('a tabela do shader devolve a origem de cada ponto da tela', () => {
  const table = strandTable(spaghettiStrands(0, 30, 1000, 0.9), 1000, (Math.PI * 2) / 30);
  for (const j of [0, 100, 383]) assert.ok(Math.abs(table.data[(4 * (SAMPLES + 1) + j) * 4] - (j / (SAMPLES - 1)) * 1000) < 0.01);
});

test('os blocos encaixam: a frente em p = 0 e as costas em p = 1 cobrem a tela no lugar certo', () => {
  for (const [p, kind] of [[0, 0], [1, 1]]) {
    const v = blockTriangles(p, 5, 9, 800, W, H);
    let covered = 0;
    for (let i = 0; i < v.length; i += FLOATS) {
      assert.equal(v[i + 8], kind);
      const [x, y] = [((v[i] / v[i + 3] + 1) / 2) * W, ((v[i + 1] / v[i + 3] + 1) / 2) * H];
      assert.ok(Math.abs(x - v[i + 4]) < 0.01 && Math.abs(y - v[i + 5]) < 0.01, `p=${p}: ${x},${y} mostra ${v[i + 4]},${v[i + 5]}`);
      covered++;
    }
    assert.equal(covered, 5 * 9 * 6);
  }
});

test('cada ladrilho alcança os dois extremos do seu deslocamento', () => {
  const field = new Float32Array([100, 0, 1, 0, 300, 0, 1, 0, 9999, 9999, 0, 0, 0, 0, 0, 0]); // 4 x 1, dois ladrilhos
  const [a, b] = readTiles(field, 4, 1, { x: 1, y: 1 }, { width: 2, height: 1, cols: 2, rows: 1 });
  assert.ok(Math.abs(a.x - 199) <= 1 && a.scale > 199);
  assert.deepEqual(b, { x: 0, y: 0, scale: 1 }); // sem imagem, não conta
});

test('as transições de camadas dizem quanto tempo pedem', () => {
  for (const [name, def] of Object.entries(layerTransitions)) assert.ok((def.defaultDuration ?? 0) >= 0.7, name);
});
