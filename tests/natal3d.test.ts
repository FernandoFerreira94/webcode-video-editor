import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { BEAT, CUTS, DURATION, HITS, stateAt } from '../src/library/natal3d/timeline';
import * as agenda from '../src/library/natal3d/agenda';
import * as equipe from '../src/library/natal3d/equipe';
import { PROGRAMS } from '../src/library/natal3d/shaders';
import { VOICES } from '../src/library/natal3d/vozes';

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

test('agenda: todos os quadros são válidos e nada pula entre dois instantes vizinhos', () => {
  const step = 1 / 2000;
  // O que pode mudar de uma vez: enfeites e lâmpada (trocam fora do quadro ou com força zero) e o globo, que nasce no infinito.
  const free = new Set(['uKind', 'uBurst', 'uLamp', 'uClip', 'uTime', 'uBolha', 'uBolhaS', 'uBolhaR', 'uFace', 'uStage', 'uMob']);
  for (let t = 0; t < agenda.DURATION - step; t += 1 / 60) {
    const [a, b] = [agenda.stateAt(t), agenda.stateAt(t + step)];
    for (const [key, v] of Object.entries(a.uniforms)) {
      const [x, y] = [[v].flat(), [b.uniforms[key] ?? v].flat()];
      x.forEach((n, i) => {
        if (!Number.isFinite(n)) assert.fail(`${key} em ${t}s`);
        if (!free.has(key) && a.scene === b.scene && Math.abs(n - y[i]) >= 0.15) assert.fail(`${key}[${i}] pula de ${n} para ${y[i]} em ${t}s`);
      });
    }
  }
});

test('agenda: na troca de cena a câmera, a Bolha e o objeto continuam no lugar', () => {
  for (const [at] of agenda.CUTS.slice(1)) {
    const [a, b] = [agenda.stateAt(at - 1e-6).uniforms, agenda.stateAt(at).uniforms];
    for (const key of ['uEye', 'uAt', 'uTan', 'uSize', 'uTurn', 'uLamp', 'uBolha', 'uFace', 'uBolhaR']) {
      if (!(key in a) || !(key in b)) continue;
      const [x, y] = [[a[key]].flat(), [b[key]].flat()];
      x.forEach((n, i) => assert.ok(Math.abs(n - y[i]) < 2e-3, `${key}[${i}] pula de ${n} para ${y[i]} em ${at}s`));
    }
  }
});

test('agenda: cada fala cabe no compasso dela e o palco do shader é o mesmo da linha do tempo', () => {
  const order = Object.entries(agenda.SPEECH);
  order.slice(0, -1).forEach(([name, at], i) => {
    const end = at + agenda.VOICE_LAG + VOICES[name as keyof typeof VOICES].length / 30;
    assert.ok(end < order[i + 1][1] + 0.15, `${name} fala por cima do próximo`);
  });
  const mob = PROGRAMS.turma.match(/MOB\[5\] = vec2\[5\]\((.*)\);/)![1].match(/-?\d+\.\d+/g)!.map(Number);
  assert.deepEqual(mob, agenda.PLACES.flatMap(({ x, z }) => [x, z]));
});

test('agenda: o projeto só usa arquivos que existem e põe cada voz no tempo dela', () => {
  const project = JSON.parse(fs.readFileSync('projects/bubbly-agenda-natal/project.json', 'utf8'));
  assert.deepEqual([...project.sfx.map((s: { src: string }) => s.src), project.music.src].filter((src) => !fs.existsSync(`public/${src}`)), []);
  for (const [name, at] of Object.entries(agenda.SPEECH)) assert.ok(Math.abs(project.sfx.find((s: { id: string }) => s.id === `s-voz-${name}`).at - at - agenda.VOICE_LAG) < 0.002, name);
});

test('story da equipe: quadros válidos, sem pulo, e vozes e textos nos tempos da cena', () => {
  const free = new Set(['uTime', 'uClip', 'uBolha', 'uFace', 'uMob', 'uStage']);
  const step = 1 / 2000;
  for (let t = 0; t < equipe.DURATION - step; t += 1 / 60) {
    const [a, b] = [equipe.stateAt(t).uniforms, equipe.stateAt(t + step).uniforms];
    for (const [key, v] of Object.entries(a)) [v].flat().forEach((n, i) => {
      if (!Number.isFinite(n)) assert.fail(`${key} em ${t}s`);
      if (!free.has(key) && Math.abs(n - [b[key]].flat()[i]) >= 0.15) assert.fail(`${key}[${i}] pula em ${t}s`);
    });
  }
  const project = JSON.parse(fs.readFileSync('projects/bubbly-natal-story/project.json', 'utf8'));
  assert.deepEqual([...project.sfx.map((s: { src: string }) => s.src), project.music.src].filter((src) => !fs.existsSync(`public/${src}`)), []);
  for (const [id, at] of [['s-voz-bubbly', equipe.SPEAK], ['s-voz-todos', equipe.ALL]] as const)
    assert.ok(Math.abs(project.sfx.find((s: { id: string }) => s.id === id).at - at - agenda.VOICE_LAG) < 0.002, id);
});
