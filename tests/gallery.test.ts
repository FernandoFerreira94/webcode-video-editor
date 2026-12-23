import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { clock, excerpt, galleryItem, searchItem, stageLabel, stageOf, when } from '../src/project/gallery';
import { projectSchema } from '../src/project/schema';
import { createProjectStore } from '../src/project/store';

const project = (over: object = {}) =>
  projectSchema.parse({
    meta: { title: 'Corte' },
    source: { src: 'media/a.mp4', duration: 20 },
    cuts: [{ start: 2, end: 6 }, { start: 10, end: 16 }],
    words: [
      { text: ' Olá', start: 2, end: 3 },
      { text: 'cortada', start: 7, end: 8 },
      { text: 'Edição', start: 10, end: 11 },
      { text: 'rápida', start: 11, end: 12 },
    ],
    ...over,
  });
const overlay = { id: 'o1', type: 'punchTitle', start: 5, end: 12 };

test('etapa: exportação velha não conta', () => {
  assert.equal(stageOf(project(), 10, null), 'falta');
  assert.equal(stageOf(project({ overlays: [overlay] }), 10, null), 'animado');
  assert.equal(stageOf(project({ overlays: [overlay] }), 10, 11), 'exportado');
  assert.equal(stageOf(project({ overlays: [overlay] }), 10, 9), 'animado');
  assert.equal(stageLabel({ stage: 'animado', overlays: 1 }), '1 animação');
});

test('item usa o tempo final e ignora palavra cortada', () => {
  const item = galleryItem('a', project({ overlays: [overlay] }), 10, null);
  assert.equal(item.duration, 10);
  assert.equal(item.speech, 'Olá Edição rápida');
  assert.deepEqual(item.cuts, [{ left: 0, width: 40 }, { left: 40, width: 60 }]);
  assert.deepEqual(item.motion, [{ left: 50, width: 50 }]); // não passa do fim do vídeo
});

test('busca ignora acento e mostra o trecho só quando veio da fala', () => {
  const item = galleryItem('reel-1', project(), 10, null);
  assert.deepEqual(searchItem(item, 'CORTE'), {});
  assert.deepEqual(searchItem(item, 'edicao'), { quote: 'Olá Edição rápida' });
  assert.equal(searchItem(item, 'cortada'), null);
  const long = { name: 'x', title: 'x', speech: 'um dois três quatro cinco' };
  assert.deepEqual(searchItem(long, 'quatro cinco'), { quote: '…dois três quatro cinco' });
  assert.deepEqual(searchItem(long, 'inco'), { quote: '…três quatro cinco' });
});

test('textos: trecho, relógio e data', () => {
  assert.equal(excerpt('uma frase, bem longa', 12), 'uma frase…');
  assert.equal(clock(59.6), '1:00');
  const now = new Date(2026, 11, 14, 20).getTime();
  assert.equal(when(new Date(2026, 11, 14, 8, 5).getTime(), now), 'hoje, 08:05');
  assert.equal(when(new Date(2026, 11, 13, 23, 59).getTime(), now), 'ontem, 23:59');
  assert.equal(when(new Date(2026, 11, 2).getTime(), now), '2 dez');
});

test('usar um modelo cria uma cópia com nome livre, sem notas, e não mexe no original', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'copia-'));
  try {
    const store = createProjectStore(root);
    await store.write('modelo-neon', { version: 1, meta: { title: 'Modelo: Neon' }, notes: [{ id: 'n-1', start: 0, text: 'oi', status: 'sent', createdAt: '2026-01-01' }] });
    const before = await store.read('modelo-neon');
    const names = await Promise.all([store.copy('modelo-neon'), store.copy('modelo-neon')]);
    assert.deepEqual(names.sort(), ['neon-1', 'neon-2']);
    const { project } = await store.read('neon-1');
    assert.equal(project.meta.title, 'Neon 1');
    assert.equal(project.notes.length, 0);
    assert.deepEqual(await store.read('modelo-neon'), before);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
