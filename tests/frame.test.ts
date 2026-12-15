import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRAMES } from '../src/library/scenes/base';
import { videoFrame } from '../src/project/frame';
import { projectSchema } from '../src/project/schema';

const project = (...scenes: [start: number, end: number, video: string][]) =>
  projectSchema.parse({
    overlays: [
      ...scenes.map(([start, end, video], i) => ({ id: `s${i}`, type: 'sceneRays', start, end, props: { video } })),
      { id: 'titulo', type: 'punchTitle', start: 0, end: 20, props: { text: 'x' } },
    ],
  });

test('sem cenário o vídeo ocupa a tela cheia, mesmo com outras animações', () => {
  const f = videoFrame(project([2, 5, 'cartao']), 1);
  assert.deepEqual([f.x, f.y, f.w, f.h, f.p], [0, 0, 1, 1, 0]);
});

test('no meio do cenário o vídeo está no encaixe escolhido e volta à tela cheia no fim', () => {
  const p = project([2, 5, 'circulo']);
  assert.equal(videoFrame(p, 3).w, FRAMES.circulo.w);
  assert.ok(videoFrame(p, 4.999).w > 0.99);
});

test('cenários emendados levam o vídeo de um encaixe ao outro sem passar pela tela cheia', () => {
  const p = project([2, 5, 'cartao'], [5, 8, 'metade']);
  assert.equal(videoFrame(p, 4.999).w, FRAMES.cartao.w);
  assert.ok(Math.abs(videoFrame(p, 5).w - FRAMES.cartao.w) < 1e-6);
  assert.equal(videoFrame(p, 6).y, FRAMES.metade.y);
});
