import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { freeName, readJob, startPrepare } from '../src/project/jobs';

test('nome novo não reaproveita projeto existente e tarefa morta vira erro', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.equal(freeName(root, 'reel (final)'), 'reel-final');
  const dir = path.join(root, 'projects', 'reel');
  fs.mkdirSync(dir, { recursive: true });
  assert.equal(freeName(root, 'reel'), 'reel-2');
  fs.writeFileSync(path.join(dir, '.job.json'), JSON.stringify({ kind: 'export', state: 'running', pid: 2 ** 30 }));
  assert.equal(readJob(root, 'reel')?.state, 'error');
  assert.throws(() => readJob(root, '../fora'), /inválido/);
  assert.throws(() => startPrepare(root, 'nota.txt'), /Envie um vídeo/);
});
