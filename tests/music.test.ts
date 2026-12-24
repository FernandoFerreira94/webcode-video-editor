import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { musicSrc, musicStyles, startingMusic } from '../src/library/music';

test('cada estilo tem arquivo, e o ritmo da lista é o da composição', () => {
  const script = fs.readFileSync(path.join('scripts', 'make-estilos-musica.py'), 'utf8');
  const composed = [...script.matchAll(/^def (\w+)\(\):\r?\n    s = Song\((\d+),/gm)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(musicStyles.map((m) => [m.name, m.bpm]).sort(), composed.sort());
  assert.deepEqual(musicStyles.filter((m) => !fs.existsSync(path.join('public', musicSrc(m.name)))), []);
});

test('a música entra baixa quando há fala e conduz quando não há', () => {
  assert.ok(startingMusic('x', true).volume < startingMusic('x', false).volume);
});
