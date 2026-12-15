import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRAMES } from '../src/library/scenes/base';
import { cutoutAt, needsCutout, videoFrame } from '../src/project/frame';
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

test('a legenda sobe só com o rosto na metade de cima, e aos poucos na troca', () => {
  const p = project([2, 5, 'topo'], [5, 8, 'metade']);
  assert.equal(videoFrame(p, 4).lift, 1);
  assert.equal(videoFrame(p, 7).lift, 0);
  const middle = videoFrame(p, 5.1).lift;
  assert.ok(middle > 0 && middle < 1);
});

const place = (cutoutSrc?: string) =>
  projectSchema.parse({
    source: { src: 'media/a.mp4', duration: 20, cutoutSrc },
    overlays: [{ id: 'lugar', type: 'scenePlace', start: 2, end: 5, props: {} }],
  });

test('cenário de lugar troca o fundo quando o recorte existe', () => {
  const p = place('media/a.cutout.webm');
  assert.equal(needsCutout(p, p.overlays[0]), false);
  assert.deepEqual(cutoutAt(p, 3), { active: true, opacity: 1, mounted: true });
  assert.equal(videoFrame(p, 3).w, 1);
  assert.equal(videoFrame(p, 3).p, 0);
  assert.equal(cutoutAt(p, 2).opacity, 0);
  assert.deepEqual(cutoutAt(p, 6), { active: false, opacity: 1, mounted: false });
});

test('sem o recorte pronto, o vídeo fica no cartão em vez de cobrir o cenário', () => {
  const p = place();
  assert.equal(needsCutout(p, p.overlays[0]), true);
  assert.equal(cutoutAt(p, 3).active, false);
  assert.equal(videoFrame(p, 3).w, FRAMES.cartao.w);
});
