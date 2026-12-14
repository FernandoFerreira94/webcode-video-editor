#!/usr/bin/env node
/**
 * Gera a biblioteca de efeitos sonoros própria (sem direitos de terceiros), só com ffmpeg.
 * Uso: npm run make-sfx   → cria public/sfx/*.wav
 * Para mudar um som, ajuste a receita e rode de novo.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join('public', 'sfx');
fs.mkdirSync(OUT, { recursive: true });

// Cada receita: fonte lavfi (aevalsrc/anoisesrc) + filtros. t = tempo em segundos.
const recipes = {
  whoosh: { src: 'anoisesrc=d=0.6:c=pink:a=0.6', af: 'volume=4.5,highpass=f=500,lowpass=f=7000,afade=t=in:d=0.32:curve=exp,afade=t=out:st=0.32:d=0.28' },
  'whoosh-grave': { src: 'anoisesrc=d=0.8:c=brown:a=0.8', af: 'volume=1.6,lowpass=f=1800,afade=t=in:d=0.4:curve=exp,afade=t=out:st=0.4:d=0.4' },
  pop: { src: "aevalsrc='sin(2*PI*(900-2800*t)*t)*exp(-28*t)':d=0.16" },
  click: { src: "aevalsrc='(random(0)*2-1)*exp(-220*t)':d=0.05", af: 'highpass=f=1500' },
  tick: { src: "aevalsrc='sin(2*PI*2100*t)*exp(-90*t)':d=0.05" },
  impact: { src: "aevalsrc='sin(2*PI*52*t)*exp(-5*t)+0.45*(random(0)*2-1)*exp(-22*t)':d=1.0", af: 'lowpass=f=2200' },
  ding: { src: "aevalsrc='0.7*sin(2*PI*1320*t)*exp(-4*t)+0.35*sin(2*PI*2640*t)*exp(-7*t)':d=1.3" },
  riser: { src: "aevalsrc='0.6*sin(2*PI*(180+520*t)*t)*(t/1.6)+0.25*(random(0)*2-1)*(t/1.6)':d=1.6", af: 'highpass=f=120,afade=t=out:st=1.5:d=0.1' },
  'bass-drop': { src: "aevalsrc='sin(2*PI*(110-60*t)*t)*exp(-1.8*t)':d=1.4" },
  glitch: { src: "aevalsrc='0.5*sgn(sin(2*PI*190*t))*mod(floor(t*36),2)*exp(-3*t)+0.2*(random(0)*2-1)*mod(floor(t*23),2)':d=0.45" },
  typing: { src: "aevalsrc='0.55*(random(0)*2-1)*exp(-160*mod(t,0.085))':d=1.0", af: 'highpass=f=1200' },
  swipe: { src: 'anoisesrc=d=0.25:c=white:a=0.5', af: 'highpass=f=2500,afade=t=in:d=0.08,afade=t=out:st=0.08:d=0.17' },
};

let ok = 0;
for (const [name, r] of Object.entries(recipes)) {
  const file = path.join(OUT, `${name}.wav`);
  const af = [r.af, 'alimiter=limit=0.89:level=disabled', 'aresample=44100'].filter(Boolean).join(',');
  const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', r.src, '-af', af, '-ac', '1', file], { encoding: 'utf8' });
  if (res.status === 0) ok++;
  else console.error(`✗ ${name}: ${res.stderr || res.error}`);
}
console.log(`✓ ${ok}/${Object.keys(recipes).length} efeitos em ${OUT}`);
