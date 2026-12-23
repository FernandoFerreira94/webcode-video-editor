import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { CUTS, DURATION, landAt, stateAt, VISITS, type Cells } from '../src/library/objeto3d/timeline';

const cells: Cells = [-2.2, -1.3, -0.4, 0.5, 1.2, 1.9].map((x) => [x, 0.4]);
const numbers = (t: number) => Object.entries(stateAt(t, cells).uniforms).flatMap(([k, v]) => [v].flat().map((n) => [k, n] as const));

test('toda cena entrega só números válidos em todos os quadros', () => {
  for (let f = 0; f <= DURATION * 30; f++) for (const [key, n] of numbers(f / 30)) assert.ok(Number.isFinite(n), `${key} em ${f / 30}s`);
});

test('as cenas trocam no compasso de 2 s', () => {
  for (const [at, scene] of CUTS) {
    assert.equal(at % 2, 0);
    assert.equal(stateAt(at, cells).scene, scene);
  }
});

test('nenhum objeto pula fora da chicotada: a cada quadro o celular anda pouco', () => {
  const place = (t: number) => stateAt(t, cells).uniforms.uPhoneP as number[];
  for (let f = 1; f < 14 * 30; f++) {
    const [a, b] = [place((f - 1) / 30), place(f / 30)];
    assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < 0.35, `salto em ${f / 30}s`);
  }
});

test('a Bolha pousa em cada atendimento na batida, em cima do degrau', () => {
  VISITS.forEach((_, i) => {
    const t = landAt(i);
    assert.equal(t % 0.5, 0);
    const { uGo, uStep } = stateAt(t, cells).uniforms as Record<string, number[]>;
    const [x, top, z] = uStep.slice((i + 1) * 4);
    assert.ok(Math.hypot(uGo[0] - x, uGo[2] - z) < 1e-6 && uGo[1] > top, `fora do degrau ${i + 1}`);
  });
});

test('a agenda entrega a Bolha para a caixa no mesmo lugar e com a mesma câmera', () => {
  const [a, b] = [stateAt(26 - 1e-6, cells).uniforms, stateAt(26, cells).uniforms] as Record<string, number[]>[];
  const same = (x: number[], y: number[], what: string) => x.forEach((v, i) => assert.ok(Math.abs(v - y[i]) < 1e-3, what));
  same(a.uGo, b.uBoxP, 'posição');
  same(a.uGoR, b.uGoR, 'giro');
  same(a.uFace, b.uFace, 'rosto');
  same(a.uEye, b.uEye, 'câmera');
  same(a.uAt, b.uAt, 'alvo');
});

test('o modelo só usa arquivos que existem', () => {
  const project = JSON.parse(fs.readFileSync('projects/modelo-objeto-3d-bubbly/project.json', 'utf8'));
  const missing = [...project.sfx.map((s: { src: string }) => s.src), project.music?.src].filter((src) => src && !fs.existsSync(`public/${src}`));
  assert.deepEqual(missing, []);
});
