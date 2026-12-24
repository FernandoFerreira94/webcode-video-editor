import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

/**
 * Todo som padrão citado na biblioteca precisa existir em public/sfx e ter receita em make-sfx.mjs ou make-foley.mjs.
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

test('todo som em public/sfx tem receita, e todo som real tem arquivo', () => {
  const foley = read(path.join('scripts', 'make-foley.mjs'));
  const names = (block: string) => [...foley.split(`const ${block} = {`)[1].split('\n};')[0].matchAll(/^  '([a-z0-9-]+)': \{ sound:/gm)].map((m) => m[1]);
  const real = [
    ...['real', 'transicao', 'anima', 'move'].flatMap((block) => names(block).map((n) => `${block}-${n}.wav`)),
    ...names('ambiente').map((n) => `ambiente-${n}.mp3`),
  ];
  assert.ok(real.length > 110, `só ${real.length} sons reais encontrados: o padrão de busca quebrou?`);
  const files = fs.readdirSync(path.join('public', 'sfx')).filter((f) => /\.(wav|mp3)$/.test(f));
  assert.deepEqual(files.sort(), [...[...recipes].map((n) => `${n}.wav`), ...real].sort());
});
