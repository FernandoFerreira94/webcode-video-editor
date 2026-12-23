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

// Nota que começa em `at` segundos e decai: base das melodias curtas (sucesso, notificação, harpa...).
const note = (freq, at = 0, decay = 6, amp = 0.5) =>
  `${amp}*sin(2*PI*${freq}*(t-${at}))*exp(-${decay}*max(t-${at},0))*gte(t,${at})`;
const melody = (freqs, gap, decay, amp = 0.45) => freqs.map((f, i) => note(f, +(i * gap).toFixed(3), decay, amp)).join('+');
const noise = '(random(0)*2-1)';

// Cada receita: fonte lavfi (aevalsrc/anoisesrc) + filtros. t = tempo em segundos.
const recipes = {
  whoosh: { src: 'anoisesrc=d=0.6:c=pink:a=0.6', af: 'volume=4.5,highpass=f=500,lowpass=f=7000,afade=t=in:d=0.32:curve=exp,afade=t=out:st=0.32:d=0.28' },
  'whoosh-grave': { src: 'anoisesrc=d=0.8:c=brown:a=0.8', af: 'volume=1.6,lowpass=f=1800,afade=t=in:d=0.4:curve=exp,afade=t=out:st=0.4:d=0.4' },
  pop: { src: "aevalsrc='sin(2*PI*(900-2800*t)*t)*exp(-28*t)':d=0.16" },
  click: { src: "aevalsrc='(random(0)*2-1)*exp(-220*t)':d=0.05", af: 'highpass=f=1500' },
  // Interface: mouse (aperta e solta), dedo na tela e chave que liga.
  clique: { src: `aevalsrc='0.9*${noise}*(exp(-420*t)+0.6*exp(-480*max(t-0.075,0))*gte(t,0.075))+0.35*sin(2*PI*1500*t)*exp(-170*t)':d=0.16`, af: 'highpass=f=700,lowpass=f=9000' },
  toque: { src: "aevalsrc='0.8*sin(2*PI*(420-700*t)*t)*exp(-48*t)+0.15*(random(0)*2-1)*exp(-300*t)':d=0.14" },
  chave: { src: `aevalsrc='0.5*${noise}*exp(-320*t)+0.45*sin(2*PI*760*t)*exp(-60*t)+0.5*sin(2*PI*1140*(t-0.06))*exp(-42*max(t-0.06,0))*gte(t,0.06)':d=0.24` },
  tick: { src: "aevalsrc='sin(2*PI*2100*t)*exp(-90*t)':d=0.05" },
  impact: { src: "aevalsrc='sin(2*PI*52*t)*exp(-5*t)+0.45*(random(0)*2-1)*exp(-22*t)':d=1.0", af: 'lowpass=f=2200' },
  ding: { src: "aevalsrc='0.7*sin(2*PI*1320*t)*exp(-4*t)+0.35*sin(2*PI*2640*t)*exp(-7*t)':d=1.3" },
  riser: { src: "aevalsrc='0.6*sin(2*PI*(180+520*t)*t)*(t/1.6)+0.25*(random(0)*2-1)*(t/1.6)':d=1.6", af: 'highpass=f=120,afade=t=out:st=1.5:d=0.1' },
  'bass-drop': { src: "aevalsrc='sin(2*PI*(110-60*t)*t)*exp(-1.8*t)':d=1.4" },
  glitch: { src: "aevalsrc='0.5*sgn(sin(2*PI*190*t))*mod(floor(t*36),2)*exp(-3*t)+0.2*(random(0)*2-1)*mod(floor(t*23),2)':d=0.45" },
  typing: { src: "aevalsrc='0.55*(random(0)*2-1)*exp(-160*mod(t,0.085))':d=1.0", af: 'highpass=f=1200' },
  // Fase 4: sons das transições e câmeras novas.
  'whoosh-giro': { src: 'anoisesrc=d=0.55:c=pink:a=0.7', af: "volume=4,bandpass=f=1400:width_type=h:w=1600,tremolo=f=14:d=0.7,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.27:d=0.28" },
  shimmer: { src: "aevalsrc='(0.3*sin(2*PI*2093*t)+0.25*sin(2*PI*2637*t)+0.2*sin(2*PI*3136*t)+0.15*sin(2*PI*4186*t))*sin(PI*t/1.1)*(0.75+0.25*sin(2*PI*9*t))':d=1.1", af: 'highpass=f=1500' },
  thud: { src: "aevalsrc='sin(2*PI*(95-70*t)*t)*exp(-14*t)+0.3*(random(0)*2-1)*exp(-60*t)':d=0.45", af: 'lowpass=f=1400' },
  heartbeat: { src: "aevalsrc='sin(2*PI*58*t)*exp(-26*t)+0.7*sin(2*PI*52*mod(t+0.8,1))*exp(-26*mod(t+0.8,1))*gte(t,0.2)':d=0.75", af: 'lowpass=f=400,volume=2.5' },
  shutter: { src: "aevalsrc='(random(0)*2-1)*(exp(-260*t)+0.8*exp(-240*abs(t-0.07))*gte(t,0.06))':d=0.16", af: 'highpass=f=900' },
  'riser-curto': { src: "aevalsrc='0.5*sin(2*PI*(300+1400*t)*t)*(t/0.5)+0.3*(random(0)*2-1)*(t/0.5)':d=0.5", af: 'highpass=f=200,afade=t=out:st=0.46:d=0.04' },
  // Fase 4, segunda leva: movimento.
  'whoosh-suave': { src: 'anoisesrc=d=0.9:c=brown:a=0.8', af: 'volume=2.2,lowpass=f=3000,afade=t=in:d=0.45,afade=t=out:st=0.45:d=0.45' },
  'whoosh-longo': { src: 'anoisesrc=d=1.1:c=pink:a=0.6', af: 'volume=4,bandpass=f=1800:width_type=h:w=2400,afade=t=in:d=0.6:curve=exp,afade=t=out:st=0.6:d=0.5' },
  swish: { src: 'anoisesrc=d=0.18:c=white:a=0.5', af: 'highpass=f=3500,afade=t=in:d=0.05,afade=t=out:st=0.05:d=0.13' },
  'swish-duplo': { src: `aevalsrc='0.6*${noise}*(exp(-pow((t-0.08)/0.04,2))+exp(-pow((t-0.27)/0.04,2)))':d=0.4`, af: 'highpass=f=3000' },
  reverso: { src: `aevalsrc='(0.4*${noise}+0.4*sin(2*PI*220*t))*pow(t/0.9,3)':d=0.9`, af: 'highpass=f=200' },
  enviar: { src: `aevalsrc='(0.3*sin(2*PI*(500+2500*t)*t)+0.3*${noise})*sin(PI*t/0.3)':d=0.3`, af: 'highpass=f=800' },
  vento: { src: 'anoisesrc=d=2:c=pink:a=0.6', af: 'volume=4,bandpass=f=600:width_type=h:w=500,tremolo=f=0.7:d=0.6,afade=t=in:d=0.5,afade=t=out:st=1.4:d=0.6' },
  // Estalos e toques curtos.
  'pop-grave': { src: "aevalsrc='sin(2*PI*(320-900*t)*t)*exp(-22*t)':d=0.17" },
  'pop-duplo': { src: "aevalsrc='sin(2*PI*(900-2800*t)*t)*exp(-28*t)*lt(t,0.12)+sin(2*PI*(1100-2800*(t-0.12))*(t-0.12))*exp(-28*(t-0.12))*gte(t,0.12)':d=0.3" },
  bolha: { src: "aevalsrc='0.8*sin(2*PI*(300+1800*t)*t)*exp(-9*t)*(1-exp(-80*t))':d=0.3" },
  gota: { src: "aevalsrc='0.8*sin(2*PI*(1400-2600*t)*t)*exp(-16*t)':d=0.5", af: 'aecho=0.8:0.6:90:0.4' },
  plim: { src: `aevalsrc='${note(2637, 0, 9, 0.6)}+${note(5274, 0, 14, 0.3)}':d=0.5` },
  beep: { src: "aevalsrc='0.5*sin(2*PI*1000*t)':d=0.12", af: 'afade=t=in:d=0.005,afade=t=out:st=0.1:d=0.02' },
  'tick-tock': { src: "aevalsrc='0.7*sin(2*PI*(1900+500*mod(floor(t*4),2))*t)*exp(-90*mod(t,0.25))':d=0.75" },
  relogio: { src: `aevalsrc='0.6*${noise}*exp(-300*mod(t,0.5))':d=2`, af: 'highpass=f=2500' },
  risco: { src: `aevalsrc='${noise}*(0.4+0.6*abs(sin(2*PI*7*t)))*sin(PI*t/0.5)':d=0.5`, af: 'bandpass=f=3500:width_type=h:w=3000' },
  palma: { src: `aevalsrc='${noise}*(exp(-300*t)+exp(-300*abs(t-0.012))+exp(-90*max(t-0.024,0))*gte(t,0.024))':d=0.25`, af: 'bandpass=f=1300:width_type=h:w=1600,volume=2' },
  'obturador-triplo': { src: `aevalsrc='${noise}*exp(-260*mod(t,0.12))*lt(t,0.36)':d=0.4`, af: 'highpass=f=900' },
  // Peso e impacto.
  boom: { src: `aevalsrc='sin(2*PI*(70-25*t)*t)*exp(-2.2*t)+0.5*${noise}*exp(-12*t)':d=1.6`, af: 'lowpass=f=900,volume=1.5' },
  'sub-hit': { src: "aevalsrc='sin(2*PI*(90-80*t)*t)*exp(-9*t)':d=0.5" },
  terremoto: { src: 'anoisesrc=d=1.6:c=brown:a=1', af: 'lowpass=f=140,tremolo=f=11:d=0.6,volume=6,afade=t=in:d=0.15,afade=t=out:st=1.1:d=0.5' },
  kick: { src: "aevalsrc='sin(2*PI*(50+100*exp(-30*t))*t)*exp(-9*t)':d=0.4" },
  snare: { src: `aevalsrc='0.5*sin(2*PI*190*t)*exp(-25*t)+0.6*${noise}*exp(-18*t)':d=0.3`, af: 'highpass=f=150' },
  hihat: { src: `aevalsrc='0.6*${noise}*exp(-60*t)':d=0.1`, af: 'highpass=f=7000' },
  rufar: { src: `aevalsrc='0.5*${noise}*exp(-70*mod(t,0.045))*(0.3+t)':d=0.7`, af: 'highpass=f=250,lowpass=f=4000' },
  // Tecnologia e falha.
  zap: { src: "aevalsrc='0.6*sgn(sin(2*PI*(2400-9000*t)*t))*exp(-14*t)':d=0.22", af: 'lowpass=f=6000' },
  laser: { src: "aevalsrc='0.6*sin(2*PI*(3200-7000*t)*t)*exp(-7*t)':d=0.22" },
  scanner: { src: "aevalsrc='0.4*sin(2*PI*(600+900*t)*t)*(0.6+0.4*sin(2*PI*30*t))':d=0.7", af: 'afade=t=in:d=0.05,afade=t=out:st=0.55:d=0.15' },
  'tv-desliga': { src: "aevalsrc='0.4*sin(2*PI*9000*exp(-9*t)*t)*exp(-5*t)+0.8*sin(2*PI*60*t)*exp(-25*t)':d=0.6" },
  estatica: { src: 'anoisesrc=d=0.5:c=white:a=0.4', af: 'highpass=f=1000,tremolo=f=40:d=0.5,afade=t=in:d=0.02,afade=t=out:st=0.45:d=0.05' },
  'power-up': { src: "aevalsrc='0.3*sgn(sin(2*PI*330*pow(2,floor(t/0.06)/4)*t))':d=0.48", af: 'lowpass=f=6000,afade=t=out:st=0.4:d=0.08' },
  'power-down': { src: "aevalsrc='0.5*sin(2*PI*600*exp(-3*t)*t)*exp(-1.5*t)':d=0.8" },
  buzz: { src: "aevalsrc='0.5*sgn(sin(2*PI*110*t))*exp(-3*t)':d=0.6", af: 'lowpass=f=1200' },
  'beep-erro': { src: "aevalsrc='0.4*sgn(sin(2*PI*196*t))*lt(mod(t,0.2),0.13)':d=0.4", af: 'lowpass=f=2500' },
  alarme: { src: "aevalsrc='0.4*sgn(sin(2*PI*(700+250*sgn(sin(2*PI*3*t)))*t))':d=1", af: 'lowpass=f=4000,afade=t=in:d=0.02,afade=t=out:st=0.9:d=0.1' },
  // Melodias curtas: resultado, aviso, dinheiro.
  sucesso: { src: `aevalsrc='${melody([659, 988], 0.11, 6)}':d=0.9` },
  notificacao: { src: `aevalsrc='${melody([880, 1175, 1568], 0.09, 9)}':d=0.8` },
  mensagem: { src: `aevalsrc='${melody([1047, 1397], 0.07, 22, 0.6)}':d=0.3` },
  vitoria: { src: `aevalsrc='${melody([523, 659, 784, 1047], 0.1, 3.5, 0.35)}':d=1.2`, af: 'afade=t=out:st=1:d=0.2' },
  derrota: { src: "aevalsrc='0.4*sin(2*PI*(392-22*floor(t/0.3))*t+3*sin(2*PI*6*t))*(1-0.6*mod(t,0.3)/0.3)':d=1.2", af: 'lowpass=f=2500,afade=t=out:st=0.95:d=0.25' },
  harpa: { src: `aevalsrc='${melody([523, 587, 659, 784, 880, 1047, 1175, 1319], 0.06, 5, 0.3)}':d=1.3`, af: 'afade=t=out:st=1:d=0.3' },
  brilho: { src: `aevalsrc='${[[3136, 0], [3951, 0.07], [4699, 0.13], [3520, 0.21], [5274, 0.28], [4186, 0.36]].map(([f, at]) => note(f, at, 18, 0.35)).join('+')}':d=0.7` },
  sino: { src: `aevalsrc='${note(440, 0, 2, 0.5)}+${note(1108, 0, 3, 0.3)}+${note(1760, 0, 4, 0.2)}+${note(2640, 0, 5, 0.1)}':d=2`, af: 'afade=t=out:st=1.6:d=0.4' },
  moeda: { src: "aevalsrc='0.35*sgn(sin(2*PI*988*t))*lt(t,0.08)+0.35*sgn(sin(2*PI*1319*t))*gte(t,0.08)*exp(-7*(t-0.08))':d=0.6", af: 'lowpass=f=7000' },
  registradora: { src: `aevalsrc='0.7*${noise}*exp(-200*t)+${note(2093, 0.07, 6, 0.6)}+${note(4186, 0.07, 9, 0.3)}':d=0.9` },
  contagem: { src: "aevalsrc='0.45*sin(2*PI*880*t)*lt(mod(t,0.4),0.1)*lt(t,1.2)+0.45*sin(2*PI*1760*t)*gte(t,1.2)*exp(-4*(t-1.2))':d=1.8" },
  // Clima.
  suspense: { src: "aevalsrc='0.5*sin(2*PI*55*t)*(0.7+0.3*sin(2*PI*5*t))+0.3*sin(2*PI*82.4*t)+0.15*sin(2*PI*58.3*t)':d=2", af: 'afade=t=in:d=0.6,afade=t=out:st=1.4:d=0.6' },
  elastico: { src: "aevalsrc='0.7*sin(2*PI*(180+90*sin(2*PI*9*t))*t)*exp(-5*t)':d=0.7" },
  fogo: { src: `aevalsrc='${noise}*(0.25+0.75*gt(random(1),0.985))*sin(PI*t/1.2)':d=1.2`, af: 'highpass=f=300,lowpass=f=5000' },
  swipe: { src: 'anoisesrc=d=0.25:c=white:a=0.5', af: 'highpass=f=2500,afade=t=in:d=0.08,afade=t=out:st=0.08:d=0.17' },
};

// `npm run make-sfx -- zap laser` gera só os nomes pedidos; sem nomes, gera todos.
const only = process.argv.slice(2);
const todo = Object.entries(recipes).filter(([name]) => !only.length || only.includes(name));
let ok = 0;
for (const [name, r] of todo) {
  const file = path.join(OUT, `${name}.wav`);
  const af = [r.af, 'alimiter=limit=0.89:level=disabled', 'aresample=44100'].filter(Boolean).join(',');
  const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', r.src, '-af', af, '-ac', '1', file], { encoding: 'utf8' });
  if (res.status === 0) ok++;
  else console.error(`✗ ${name}: ${res.stderr || res.error}`);
}
console.log(`✓ ${ok}/${todo.length} efeitos em ${OUT}`);
