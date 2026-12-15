import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectSchema, type Project } from '../src/project/schema';
import { removeCut, removeRange, splitAt } from '../src/project/cuts';
import { outputDuration, outputWords } from '../src/project/time';

const make = (p: object = {}): Project => projectSchema.parse({ source: { src: 'media/x.mp4', duration: 10 }, ...p });

test('cortar divide o trecho sem mudar a duração do vídeo', () => {
  const p = splitAt(make(), 4)!;
  assert.deepEqual(p.cuts, [{ start: 0, end: 4 }, { start: 4, end: 10 }]);
  assert.equal(outputDuration(p), 10);
});

test('cortar usa o tempo do bruto quando já existem pausas removidas', () => {
  const p = splitAt(make({ cuts: [{ start: 1, end: 3 }, { start: 5, end: 9 }] }), 3)!;
  assert.deepEqual(p.cuts, [{ start: 1, end: 3 }, { start: 5, end: 6 }, { start: 6, end: 9 }]);
});

test('não corta em cima de uma emenda, nas pontas ou sem vídeo', () => {
  const p = make({ cuts: [{ start: 0, end: 4 }, { start: 5, end: 9 }] });
  for (const t of [0, 4, 8, 20]) assert.equal(splitAt(p, t), null);
  assert.equal(splitAt(projectSchema.parse({}), 1), null);
});

test('apagar um trecho puxa o que vem depois e tira o que estava só dentro dele', () => {
  const span = (id: string, start: number, end: number) => ({ id, type: 'x', start, end });
  const p = removeCut(
    make({
      cuts: [{ start: 0, end: 4 }, { start: 4, end: 6 }, { start: 6, end: 10 }],
      overlays: [span('antes', 1, 2), span('dentro', 4.2, 5.5), span('atravessa', 3, 5), span('depois', 7, 8)],
      camera: [span('cobre', 3, 8)],
      transitions: [{ id: 't1', type: 'x', at: 4 }, { id: 't2', type: 'x', at: 6 }, { id: 't3', type: 'x', at: 9 }],
      sfx: [{ id: 's1', src: 'a', at: 5 }, { id: 's2', src: 'a', at: 6 }],
      notes: [{ id: 'n', start: 5, end: 7, text: 'oi' }],
    }),
    1,
  )!;
  assert.equal(outputDuration(p), 8);
  assert.deepEqual(p.overlays.map((o) => [o.id, o.start, o.end]), [['antes', 1, 2], ['atravessa', 3, 4], ['depois', 5, 6]]);
  assert.deepEqual(p.camera.map((c) => [c.start, c.end]), [[3, 6]]);
  assert.deepEqual(p.transitions.map((t) => [t.id, t.at]), [['t1', 4], ['t3', 7]]);
  assert.deepEqual(p.sfx.map((s) => [s.id, s.at]), [['s2', 4]]);
  assert.deepEqual([p.notes[0].start, p.notes[0].end], [4, 5]); // correção nunca some
});

test('apagar o último trecho não deixa transição no fim do vídeo; o único trecho não sai', () => {
  const two = make({ cuts: [{ start: 0, end: 4 }, { start: 4, end: 10 }], transitions: [{ id: 't', type: 'x', at: 4 }] });
  assert.equal(removeCut(two, 1)!.transitions.length, 0);
  assert.equal(removeCut(make(), 0), null);
});

test('palavra que começa no corte sai junto com o trecho apagado', () => {
  const p = splitAt(make({ words: [{ text: 'fica', start: 1, end: 2 }, { text: 'sai', start: 4, end: 5 }] }), 4)!;
  assert.deepEqual(outputWords(removeCut(p, 1)!).map((w) => w.text), ['fica']);
});

test('retirar do ponto A ao B tira só o meio, em qualquer ordem', () => {
  const p = removeRange(make(), 3, 5)!;
  assert.deepEqual(p.cuts, [{ start: 0, end: 3 }, { start: 5, end: 10 }]);
  assert.deepEqual(removeRange(make(), 5, 3)!.cuts, p.cuts);
});

test('retirar passando por cima de emendas tira todos os pedaços do intervalo', () => {
  const p = removeRange(
    make({
      cuts: [{ start: 0, end: 4 }, { start: 5, end: 7 }, { start: 8, end: 10 }],
      sfx: [{ id: 's', src: 'a', at: 5 }, { id: 'fim', src: 'a', at: 7.5 }],
    }),
    3,
    7,
  )!;
  assert.deepEqual(p.cuts, [{ start: 0, end: 3 }, { start: 9, end: 10 }]);
  assert.deepEqual(p.sfx.map((s) => [s.id, s.at]), [['fim', 3.5]]);
});

test('retirar até o último quadro não deixa sobra; o vídeo inteiro ou nada não sai', () => {
  const last = 10 - 1 / make().meta.fps; // o cursor para no último quadro, não no fim
  assert.deepEqual(removeRange(make(), 8, last)!.cuts, [{ start: 0, end: 8 }]);
  assert.equal(removeRange(make(), 0, last), null);
  assert.equal(removeRange(make(), 4, 4), null);
  assert.equal(removeRange(projectSchema.parse({}), 1, 2), null);
});
