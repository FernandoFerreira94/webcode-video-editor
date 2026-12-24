import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupSounds } from '../components/editor/sound-groups';

const sounds = ['sfx/whoosh.wav', 'sfx/transicao-suga.wav', 'sfx/anima-mola.wav', 'sfx/move-skate.wav', 'sfx/real-agua-torneira.wav', 'sfx/ambiente-cafe.mp3', 'media/real-minha-voz.mp3'].map((src) => ({ src }));
const names = (...args: [string?, (string | null)?]) => groupSounds(sounds, ...args).map((g) => [g.name, ...g.sounds.map((s) => s.src)]);

test('cada som aparece uma vez, no grupo de onde ele vem', () => {
  assert.deepEqual(names(), [
    ['Meus arquivos', 'media/real-minha-voz.mp3'],
    ['Transições', 'sfx/transicao-suga.wav'],
    ['Animações', 'sfx/anima-mola.wav'],
    ['Objetos em movimento', 'sfx/move-skate.wav'],
    ['Sons reais', 'sfx/real-agua-torneira.wav'],
    ['Ambiente', 'sfx/ambiente-cafe.mp3'],
    ['Efeitos', 'sfx/whoosh.wav'],
  ]);
});

test('a busca ignora acento e espaço, e o filtro mostra só um grupo', () => {
  assert.deepEqual(names('água torneira'), [['Sons reais', 'sfx/real-agua-torneira.wav']]);
  assert.deepEqual(names('', 'Ambiente'), [['Ambiente', 'sfx/ambiente-cafe.mp3']]);
  assert.deepEqual(names('nada disso'), []);
});
