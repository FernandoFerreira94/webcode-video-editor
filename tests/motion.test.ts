import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cameraMoves } from '../src/library/camera';
import { transitions } from '../src/library/transitions';
import { fastTransitions } from '../src/library/transitions/fast';
import { coverTilt, divePath, glide, jellyBulge, phonePath, smear, travel } from '../src/library/transitions/fast/motion';
import { ease, sweep, whip, whipSpeed } from '../src/library/core/motion';
import { coverRotate, coverSpin } from '../src/library/core/motion-blur';
import { SFX_PEAK } from '../src/project/auto-sfx';

const FPS = 30;

// Estes terminam fechados de propósito: o corte seco faz parte do efeito.
const HARD_END = new Set(['crashZoom', 'pulse', 'beat']);

test('a câmera volta ao lugar antes de acabar, sem pulo no último quadro', () => {
  for (const [name, def] of Object.entries(cameraMoves)) {
    if (HARD_END.has(name)) continue;
    for (const seconds of [1.5, 3, 6]) {
      const duration = seconds * FPS;
      const s = { scale: 1, x: 0, y: 0, rotate: 0, ...def.apply(duration - 1, duration, FPS, def.schema.parse({})) };
      const jump = Math.max(Math.abs(s.scale - 1) * 100, Math.abs(s.x), Math.abs(s.y), Math.abs(s.rotate));
      assert.ok(jump < 1.5, `${name} (${seconds}s) pula ${jump.toFixed(2)}% no fim`);
    }
  }
});

test('transições que deslocam ou giram a imagem não mostram a borda do vídeo', () => {
  const [width, height] = [1080, 1920];
  const num = (s: string, re: RegExp) => Number(s.match(re)?.[1] ?? 0);
  for (const name of ['whipPan', 'whipVertical', 'slideUp', 'spin', 'shakeCut']) {
    const def = transitions[name];
    for (let p = 0; p <= 1; p += 0.01) {
      const tr = String(def.videoStyle!(p, def.schema.parse({}), { width, height }).transform);
      const both = tr.match(/translate\(([-\d.e]+)px, ([-\d.e]+)px\)/);
      const x = Math.abs(both ? Number(both[1]) : num(tr, /translateX\(([-\d.e]+)px/));
      const y = Math.abs(both ? Number(both[2]) : num(tr, /translateY\(([-\d.e]+)px/));
      const r = (Math.abs(num(tr, /rotate\(([-\d.e]+)deg/)) * Math.PI) / 180;
      const scale = num(tr, /scale\(([-\d.e]+)\)/);
      const [c, s] = [Math.abs(Math.cos(r)), Math.abs(Math.sin(r))];
      // Metade da tela (mais o deslocamento) vista do eixo da imagem girada tem que caber na metade dela.
      const needX = ((width / 2 + x) * c + (height / 2 + y) * s) / (width / 2);
      const needY = ((width / 2 + x) * s + (height / 2 + y) * c) / (height / 2);
      assert.ok(scale + 1e-6 >= Math.max(needX, needY), `${name} mostra a borda em p=${p.toFixed(2)}`);
    }
  }
});

const grid = Array.from({ length: 1001 }, (_, i) => i / 1000);

test('rápidas: a curva começa e termina parada, não pula e tem o pico da velocidade no corte', () => {
  for (const [name, curve] of Object.entries({ travel, glide })) {
    assert.equal(curve(0), 0, name);
    assert.equal(curve(1), 1, name);
    const speed = grid.slice(1).map((p, i) => curve(p) - curve(grid[i]));
    assert.ok(Math.max(...speed.map(Math.abs)) < 0.005, `${name} dá um salto`);
    const peak = grid[speed.indexOf(Math.max(...speed)) + 1];
    assert.ok(Math.abs(peak - 0.5) < 0.02, `${name}: pico em p=${peak}`);
    // Sem tranco: a velocidade chega e sai do corte igual.
    assert.ok(Math.abs(speed[499] - speed[500]) < 2e-4, `${name} muda de velocidade no corte`);
  }
  const top = Math.max(...grid.map(travel));
  assert.ok(top > 1.02 && top < 1.05, `sobra de ${top}`);
});

test('rápidas: o rastro some quando a cena para', () => {
  assert.equal(smear(travel, 0, 18), 0);
  assert.equal(smear(travel, 1, 18), 0);
  assert.ok(smear(travel, 0.5, 18) > 0.05);
  // Metade dos quadros, o dobro da velocidade por quadro.
  assert.ok(smear(travel, 0.45, 9) > smear(travel, 0.45, 18) * 1.8);
});

test('rápidas: celular, mergulho e gelatina não pulam e entregam a cena nova em pé e em tela cheia', () => {
  for (const lying of [true, false]) {
    const [a, b] = [phonePath(0, lying), phonePath(1, lying)];
    assert.deepEqual([a.pull, a.spin, a.tumble + a.camera], [0, 0, 0]);
    assert.ok(Math.abs(b.pull) < 1e-9 && b.spin === 360 && b.tumble + b.camera === 0);
    // A troca da tela acontece quando ela está de costas.
    const cut = phonePath(lying ? 0.41 : 0.48, lying).spin;
    assert.ok(cut > 90 && cut < 270, `giro de ${cut} graus na troca`);
  }
  const end = divePath(1);
  assert.ok(Math.abs(end.inner - 1) < 1e-9 && end.open === 1 && end.square === 1);
  // Depois que a abertura virou a tela, a cena nova não pode encolher e mostrar a antiga.
  for (const p of grid.filter((x) => x > 0.72)) assert.ok(divePath(p).inner > 0.999, `mergulho descobre a borda em p=${p}`);
  assert.ok(Math.abs(jellyBulge(0.4999) - jellyBulge(0.5)) < 1e-3);
  for (const deg of [0, 4, 8, 14]) {
    const [half, depth] = [540, 2000];
    const r = (deg * Math.PI) / 180;
    const edge = (half * Math.cos(r) * depth) / (depth + half * Math.sin(r));
    assert.ok(edge * coverTilt(deg, half, depth) >= half - 1e-6, `face a ${deg} graus descobre a borda`);
  }
});

test('chicote e faixas: contínuos dos dois lados, com o zoom sempre cobrindo o deslocamento', () => {
  for (const p of grid) {
    const { t, cover } = whip(p);
    assert.ok(cover >= Math.abs(t) - 0.012, `p=${p}: anda ${t} e cobre ${cover}`);
  }
  assert.ok(Math.abs(whip(0).t) < 1e-9 && Math.abs(whip(1).t) < 1e-9 && Math.abs(whip(1).cover) < 1e-9);
  assert.ok(Math.min(...grid.filter((p) => p > 0.5).map((p) => whip(p).t)) < -0.05, 'o chicote tem que passar do ponto e voltar');
  assert.ok(whipSpeed(0.5) > 0.99 && whipSpeed(0) === 0 && whipSpeed(1) === 0);
  assert.deepEqual([sweep(0), sweep(0.5), sweep(1)], [0, 0.5, 1]);
});

test('giro antigo: o zoom não pulsa depois da diagonal e cobre a tela em qualquer ângulo', () => {
  let before = 0;
  for (let deg = 0; deg <= 360; deg += 2) {
    const s = coverSpin(deg, 1080, 1920);
    assert.ok(s >= before - 1e-9 && s >= coverRotate(deg, 1080, 1920) - 1e-9, `a ${deg} graus`);
    before = s;
  }
});

test('deslizes lentos de câmera saem do lugar numa direção só', () => {
  for (const [name, axis] of [['drift', 'x'], ['pan', 'y']] as const) {
    const def = cameraMoves[name];
    const props = def.schema.parse({});
    const at = Array.from({ length: 75 }, (_, f) => def.apply(f, 90, 30, props)[axis] ?? 0);
    at.forEach((v, f) => assert.ok(f === 0 || v >= at[f - 1] - 1e-6, `${name} volta no quadro ${f}`));
  }
});

test('rápidas: toda transição do pacote desenha as duas cenas e cabe no ritmo', () => {
  for (const [name, def] of Object.entries(fastTransitions)) {
    assert.ok(def.Scenes, `${name} sem Scenes`);
    assert.ok(def.defaultDuration! >= 0.35 && def.defaultDuration! <= 0.8, `${name} dura ${def.defaultDuration}s`);
    assert.deepEqual(transitions[name], def);
  }
});

/** Instante mais forte de um WAV mono/estéreo de 16 bits, em janelas de 20 ms. */
const loudest = (file: string) => {
  const b = readFileSync(file);
  const [ch, rate] = [b.readUInt16LE(22), b.readUInt32LE(24)];
  let i = 12;
  while (b.toString('ascii', i, i + 4) !== 'data') i += 8 + b.readUInt32LE(i + 4);
  i += 8;
  const n = Math.floor((b.length - i) / (ch * 2));
  const w = Math.floor(rate * 0.02);
  let best = 0;
  let at = 0;
  for (let k = 0; k + w < n; k += w >> 1) {
    let sum = 0;
    for (let j = 0; j < w; j++) sum += (b.readInt16LE(i + (k + j) * ch * 2) / 32768) ** 2;
    if (sum > best) [best, at] = [sum, (k + w / 2) / rate];
  }
  return at;
};

test('o pico de todo som de transição está medido certo, para cair no corte', () => {
  for (const [name, def] of Object.entries(transitions)) {
    if (!def.sfx) continue;
    assert.ok(def.sfx in SFX_PEAK, `${name}: falta o pico de ${def.sfx} em SFX_PEAK`);
    assert.ok(Math.abs(loudest(`public/sfx/${def.sfx}.wav`) - SFX_PEAK[def.sfx]) < 0.03, `pico de ${def.sfx} mudou`);
  }
});

test('contador com freada exponencial termina no número exato', () => {
  assert.equal(ease.expoOut(0), 0);
  assert.equal(8420 * ease.expoOut(1), 8420);
});
