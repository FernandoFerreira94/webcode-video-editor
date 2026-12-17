import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupTypes, UNGROUPED } from '../components/editor/groups';
import { cameraMoves } from '../src/library/camera';
import { overlays } from '../src/library/registry';
import { transitions } from '../src/library/transitions';

test('todo card da biblioteca aparece uma vez, em um grupo com nome', () => {
  for (const [kind, defs] of [['overlay', overlays], ['transition', transitions], ['camera', cameraMoves]] as const) {
    const groups = groupTypes(kind, Object.keys(defs));
    assert.deepEqual(groups.find((g) => g.name === UNGROUPED)?.types ?? [], [], `sem grupo em ${kind}`);
    assert.deepEqual(groups.flatMap((g) => g.types).sort(), Object.keys(defs).sort());
  }
});

test('marca vem antes do tipo, e a transição "bubble" não é da Bubbly', () => {
  assert.deepEqual(groupTypes('overlay', ['countdown', 'sceneWebcode', 'sceneBubblySky', 'bubblyLogo', 'bubblyShowEnd']), [
    { name: 'Showreel Bubbly', types: ['bubblyShowEnd'] },
    { name: 'Bubbly', types: ['sceneBubblySky', 'bubblyLogo'] },
    { name: 'WebCode', types: ['sceneWebcode'] },
    { name: 'Timers', types: ['countdown'] },
  ]);
  assert.equal(groupTypes('transition', ['bubble'])[0].name, 'Cortinas');
});
