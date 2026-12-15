import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { LOCATIONS } from '../src/library/scenes/Place';

test('todo lugar do cenário tem imagem e origem registrada', () => {
  const docs = fs.readFileSync('docs/LIBRARY.md', 'utf8');
  for (const name of LOCATIONS) {
    assert.ok(fs.existsSync(`public/scenes/${name}.jpg`), `falta public/scenes/${name}.jpg`);
    assert.ok(docs.includes(`\`${name}\``), `falta a licença de ${name} em docs/LIBRARY.md`);
  }
});
