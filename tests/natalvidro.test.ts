import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { bolhaAt, DROP, DURATION, uniformsAt } from '../src/library/natalvidro/timeline';

test('story em vidro: valores válidos e sem pulo fora da virada', () => {
  // Trocam de uma vez de propósito: o relógio, a batida (o ataque é seco), o índice da palavra (com o vidro ainda derretido) e as gotas que nascem no estouro.
  const free = new Set(['uTime', 'uPulse', 'uWord', 'uBeads']);
  const step = 1 / 2000;
  for (let t = 0; t < DURATION - step; t += 1 / 60) {
    const drop = t <= DROP && t + step >= DROP;
    const [a, b] = [{ ...uniformsAt(t), ...bolhaAt(t) }, { ...uniformsAt(t + step), ...bolhaAt(t + step) }] as Record<string, number | number[]>[];
    for (const [key, v] of Object.entries(a)) [v].flat().forEach((n, i) => {
      if (!Number.isFinite(n)) assert.fail(`${key} em ${t}s`);
      const limit = ['x', 'y', 'size', 'turn'].includes(key) ? 12 : 0.15;
      if (!free.has(key) && !drop && Math.abs(n - [b[key]].flat()[i]) >= limit) assert.fail(`${key}[${i}] pula em ${t}s`);
    });
  }
});

test('story em vidro: o projeto usa a trilha que segue os tempos da cena', () => {
  const project = JSON.parse(fs.readFileSync('projects/bubbly-natal-story/project.json', 'utf8'));
  assert.equal(project.durationOverride, DURATION);
  assert.ok(fs.existsSync(`public/${project.music.src}`));
});
