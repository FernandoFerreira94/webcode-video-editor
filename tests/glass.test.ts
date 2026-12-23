import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivals, cameraAt, parseEmphasis, poseBetween, routes, stopPose, trendPoints } from '../src/library/glass/shape';
import { pointerAt } from '../src/library/glass/TapCursor';
import { autoSfx, SFX_PEAK } from '../src/project/auto-sfx';
import { projectSchema } from '../src/project/schema';

test('a câmera chega na palavra marcada e fica parada até a próxima viagem', () => {
  const arrive = arrivals([0, 3, 0], 9, 1);
  assert.deepEqual(arrive, [0, 3, 6.5]);
  assert.equal(cameraAt(1.9, arrive, 1), 0);
  assert.equal(cameraAt(3, arrive, 1), 1);
  assert.equal(cameraAt(5.4, arrive, 1), 1);
  assert.equal(cameraAt(8.9, arrive, 1), 2);
});

test('paradas marcadas perto demais não atropelam a viagem anterior', () => {
  const arrive = arrivals([0, 2, 2.1], 6, 1);
  assert.deepEqual(arrive, [0, 2, 3]);
});

test('a viagem não dá salto: de quadro em quadro a câmera anda pouco e sempre para a frente', () => {
  const arrive = arrivals([0, 0, 0, 0], 8, 0.9);
  let last = 0;
  for (let f = 1; f < 240; f++) {
    const s = cameraAt(f / 30, arrive, 0.9);
    assert.ok(s >= last && s - last < 0.09, `quadro ${f}: ${last} → ${s}`);
    last = s;
  }
  for (const route of routes) assert.deepEqual(poseBetween(route, 2), stopPose(route, 2));
});

test('o destaque vale para todas as palavras entre asteriscos, e asterisco solto fica como texto', () => {
  assert.deepEqual(parseEmphasis('Recebe *na hora* certa').map((w) => [w.word, w.strong]), [['Recebe', false], ['na', true], ['hora', true], ['certa', false]]);
  assert.deepEqual(parseEmphasis('2 * 3').map((w) => w.strong), [false, false, false]);
});

test('o gráfico sobe quando a linha é de alta e desce quando é de queda', () => {
  const ends = (down: boolean) => [trendPoints(down)[0][1], trendPoints(down).at(-1)![1]];
  assert.ok(ends(false)[0] < ends(false)[1]);
  assert.ok(ends(true)[0] > ends(true)[1]);
  for (const down of [true, false]) assert.ok(trendPoints(down).every(([, y]) => y >= 0 && y <= 1));
});

test('o ponteiro está em cima do alvo na hora de cada clique', () => {
  const taps = [{ x: 0.2, y: 0.3, at: 0.8 }, { x: 0.7, y: 0.6, at: 1.2 }];
  for (const tap of taps) assert.deepEqual(pointerAt(taps, tap.at), { x: tap.x, y: tap.y });
});

const withOverlays = (overlays: unknown[]) => projectSchema.parse({ durationOverride: 20, overlays });
const times = (overlays: unknown[]) => autoSfx(withOverlays(overlays)).map((s) => [s.src.slice(4, -4), s.at]);

test('cada clique do ponteiro ganha som no mesmo instante', () => {
  const taps = [{ x: 0.2, y: 0.3, at: 0.8 }, { x: 0.7, y: 0.6, at: 1.7 }, { x: 0.7, y: 0.6, at: 9 }];
  // O último clique cai depois da saída e fica mudo.
  assert.deepEqual(times([{ id: 'c', type: 'tapCursor', start: 2, end: 5, props: { taps } }]), [['clique', 2.8], ['clique', 3.7]]);
});

test('a chave faz som ao ligar, e a viagem da câmera tem o pico do som no meio do caminho', () => {
  const stops = [{ content: 'numero' }, { content: 'chave', at: 3 }];
  assert.deepEqual(times([{ id: 'p', type: 'cameraPath', start: 1, end: 7, props: { stops, travelSeconds: 1 } }]), [
    ['whoosh-suave', Math.round((1 + 2.5 - SFX_PEAK['whoosh-suave']) * 1000) / 1000],
    ['chave', 4.9],
  ]);
});
