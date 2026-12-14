import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

/**
 * Todo som padrão citado na biblioteca precisa existir em public/sfx e ter receita em make-sfx.mjs.
 * Lê o código como texto: importar a biblioteca aqui carregaria React, Remotion e as fontes.
 */
const read = (file: string) => fs.readFileSync(file, 'utf8');
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

const referenced = new Set(
  walk(path.join('src', 'library'))
    .filter((f) => /\.tsx?$/.test(f))
    .flatMap((f) => [...read(f).matchAll(/\bsfx: '([a-z0-9-]+)'/g)].map((m) => m[1])),
);
const recipes = new Set([...read(path.join('scripts', 'make-sfx.mjs')).matchAll(/^  '?([a-z0-9-]+)'?: \{ src:/gm)].map((m) => m[1]));

test('a biblioteca cita sons', () => {
  assert.ok(referenced.size > 20, `só ${referenced.size} sons encontrados: o padrão de busca quebrou?`);
});

test('todo som citado na biblioteca existe em public/sfx', () => {
  const missing = [...referenced].filter((name) => !fs.existsSync(path.join('public', 'sfx', `${name}.wav`)));
  assert.deepEqual(missing, []);
});

test('todo som em public/sfx tem receita em make-sfx.mjs', () => {
  const files = fs.readdirSync(path.join('public', 'sfx')).filter((f) => f.endsWith('.wav')).map((f) => f.replace(/\.wav$/, ''));
  assert.deepEqual(files.filter((name) => !recipes.has(name)), []);
});
