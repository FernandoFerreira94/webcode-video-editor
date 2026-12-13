import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { syncDir } from '../src/project/sync-dir';

test('copia arquivo novo ou alterado e não regrava o que já está igual', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sync-dir-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const from = path.join(root, 'public');
  const to = path.join(root, 'bundle');
  const old = new Date('2026-01-01');

  await fs.mkdir(path.join(from, 'media'), { recursive: true });
  await fs.writeFile(path.join(from, 'media', 'a.txt'), 'a');
  await fs.utimes(path.join(from, 'media', 'a.txt'), old, old);
  await syncDir(from, to);
  const before = (await fs.stat(path.join(to, 'media', 'a.txt'))).mtimeMs;

  await fs.writeFile(path.join(from, 'media', 'b.txt'), 'novo');
  await syncDir(from, to);
  assert.equal(await fs.readFile(path.join(to, 'media', 'b.txt'), 'utf8'), 'novo');
  assert.equal((await fs.stat(path.join(to, 'media', 'a.txt'))).mtimeMs, before);

  await fs.writeFile(path.join(from, 'media', 'a.txt'), 'mudou');
  await syncDir(from, to);
  assert.equal(await fs.readFile(path.join(to, 'media', 'a.txt'), 'utf8'), 'mudou');
});
