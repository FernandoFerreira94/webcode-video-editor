import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { BEAT, CUTS, DURATION, HITS, stateAt } from '../src/library/natal3d/timeline';

test('toda cena entrega só números válidos em todos os quadros', () => {
  for (let f = 0; f <= DURATION * 30; f++)
    for (const [key, v] of Object.entries(stateAt(f / 30).uniforms)) for (const n of [v].flat()) assert.ok(Number.isFinite(n), `${key} em ${f / 30}s`);
});

test('cenas e momentos marcados caem na batida ou no meio dela', () => {
  for (const at of [...CUTS.map(([at]) => at), ...Object.values(HITS).flat()]) assert.equal((at / (BEAT / 2)) % 1, 0, `${at}s fora da grade`);
});

test('na troca de cena a câmera, o objeto e as luzes continuam no mesmo lugar', () => {
  for (const [at] of CUTS.slice(1)) {
    const [a, b] = [stateAt(at - 1e-6).uniforms, stateAt(at).uniforms];
    for (const key of ['uEye', 'uAt', 'uSize', 'uTurn', 'uLamp', 'uSpark']) {
      if (!(key in a) || !(key in b)) continue;
      const [x, y] = [[a[key]].flat(), [b[key]].flat()];
      // A lâmpada e o clarão só precisam bater quando estão acesos.
      if ((key === 'uSpark' || key === 'uLamp') && x[3] === 0 && y[3] === 0) continue;
      x.forEach((n, i) => assert.ok(Math.abs(n - y[i]) < 2e-3, `${key}[${i}] pula de ${n} para ${y[i]} em ${at}s`));
    }
  }
});

test('o projeto só usa arquivos que existem', () => {
  const project = JSON.parse(fs.readFileSync('projects/bubbly-natal-luz/project.json', 'utf8'));
  const missing = [...project.sfx.map((s: { src: string }) => s.src), project.music.src].filter((src) => !fs.existsSync(`public/${src}`));
  assert.deepEqual(missing, []);
});
