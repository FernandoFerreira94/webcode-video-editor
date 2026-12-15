import { Easing, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { springs } from '../core/motion';
import type { CameraDef } from './index';

/**
 * Segunda leva de movimentos de câmera. x/y em % da tela; todo movimento que desloca ou gira
 * a imagem soma um zoom de cobertura, senão a borda do vídeo apareceria.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Entra com mola e devolve nos últimos quadros: 0 → 1 → 0. */
const inOut = (frame: number, duration: number, fps: number, preset: keyof typeof springs = 'smooth', outFrames = 8) =>
  Math.max(0, spring({ frame, fps, config: springs[preset] }) - spring({ frame: frame - (duration - outFrames), fps, config: springs.smooth }));
const focus = (s: number, fx = 0.5, fy = 0.38) => ({ x: (0.5 - fx) * 100 * (s - 1), y: (0.5 - fy) * 100 * (s - 1) });

export const extraCameraMoves: Record<string, CameraDef> = {
  crashZoom: {
    sfx: 'laser',
    description: 'Zoom violento e seco no rosto, que fica fechado até o fim. Para a frase mais forte do vídeo ou uma reação.',
    schema: z.object({ zoom: z.number().default(1.6), focusX: z.number().default(0.5), focusY: z.number().default(0.36) }),
    apply: (frame, _duration, _fps, props) => {
      const p = interpolate(frame, [0, 5], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
      const s = 1 + ((props.zoom ?? 1.6) - 1) * p;
      return { scale: s, ...focus(s, props.focusX, props.focusY ?? 0.36) };
    },
  },
  beat: {
    sfx: 'sub-hit',
    description: 'Um soquinho de zoom a cada batida, no ritmo da música. Trechos acelerados, listas rápidas, clima de clipe.',
    schema: z.object({ bpm: z.number().default(120), strength: z.number().default(0.06) }),
    apply: (frame, _duration, fps, props) => {
      const beat = ((frame / fps) * (props.bpm ?? 120)) / 60;
      return { scale: 1 + (props.strength ?? 0.06) * Math.exp(-(beat - Math.floor(beat)) * 7) };
    },
  },
  sway: {
    description: 'Balanço lento de um lado para o outro, como barco. Conversa descontraída, história sendo contada.',
    schema: z.object({ degrees: z.number().default(2.5), seconds: z.number().default(3).describe('Tempo de um vai e vem') }),
    apply: (frame, duration, fps, props) => {
      const a = inOut(frame, duration, fps);
      const deg = props.degrees ?? 2.5;
      return { rotate: Math.sin((frame / fps / (props.seconds ?? 3)) * Math.PI * 2) * deg * a, scale: 1 + (0.03 + deg * 0.02) * a };
    },
  },
  pan: {
    description: 'Deslize vertical lento, de baixo para cima ou o contrário. Revelar algo, acompanhar um texto que entra.',
    schema: z.object({ direction: z.enum(['up', 'down']).default('up'), amount: z.number().default(4).describe('Deslocamento em % da tela') }),
    apply: (frame, duration, fps, props) => {
      const amount = props.amount ?? 4;
      const cover = inOut(frame, duration, fps);
      const p = interpolate(frame, [0, duration], [-1, 1], clamp);
      return { scale: 1 + (amount / 50 + 0.02) * cover, y: (props.direction === 'down' ? -1 : 1) * p * amount * cover };
    },
  },
  dutchRoll: {
    description: 'A câmera vai inclinando devagar enquanto aproxima. Tensão crescendo, algo errado, suspense.',
    schema: z.object({ degrees: z.number().default(7), zoom: z.number().default(1.22) }),
    apply: (frame, duration, _fps, props) => {
      const p = interpolate(frame, [0, duration - 6, duration], [0, 1, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
      return { rotate: (props.degrees ?? 7) * p, scale: 1 + ((props.zoom ?? 1.22) - 1) * p };
    },
  },
  rumble: {
    sfx: 'terremoto',
    description: 'Tremor contínuo, sem diminuir, enquanto durar. Caos, bronca, coisa grande acontecendo.',
    schema: z.object({ intensity: z.number().default(1) }),
    apply: (frame, duration, fps, props) => {
      const a = (props.intensity ?? 1) * inOut(frame, duration, fps, 'snappy', 5);
      return {
        scale: 1 + 0.05 * a,
        x: (Math.sin(frame * 2.9) + Math.sin(frame * 5.3)) * 0.45 * a,
        y: (Math.cos(frame * 3.7) + Math.sin(frame * 6.1)) * 0.35 * a,
        rotate: Math.sin(frame * 4.3) * 0.5 * a,
      };
    },
  },
  wobble: {
    sfx: 'elastico',
    description: 'A imagem balança como gelatina e vai parando. Piada, susto leve, reação exagerada.',
    schema: z.object({ degrees: z.number().default(6) }),
    apply: (frame, _duration, fps, props) => {
      const s = frame / fps;
      const decay = Math.exp(-s * 3.2);
      return { rotate: Math.sin(s * 22) * (props.degrees ?? 6) * decay, scale: 1 + 0.2 * decay };
    },
  },
  stepZoom: {
    sfx: 'tick-tock',
    description: 'Aproxima em degraus secos, um por batida. Para "primeiro, segundo, terceiro" ou tensão subindo.',
    schema: z.object({ steps: z.number().min(2).max(5).default(3), zoom: z.number().default(1.45).describe('Zoom do último degrau') }),
    apply: (frame, duration, fps, props) => {
      const n = Math.round(props.steps ?? 3);
      const each = Math.max(1, (duration - 8) / n);
      let level = 0;
      for (let i = 0; i < n; i++) level += spring({ frame: frame - i * each, fps, config: springs.snappy });
      const out = spring({ frame: frame - (duration - 8), fps, config: springs.smooth });
      const s = 1 + ((props.zoom ?? 1.45) - 1) * (level / n) * (1 - out);
      return { scale: s, ...focus(s) };
    },
  },
  reframe: {
    sfx: 'swish',
    description: 'Reenquadra: desloca o rosto para um lado e segura, abrindo espaço na tela para texto ou gráfico.',
    schema: z.object({
      side: z.enum(['left', 'right', 'up', 'down']).default('left').describe('Para onde o rosto vai'),
      amount: z.number().default(12).describe('Deslocamento em % da tela'),
    }),
    apply: (frame, duration, fps, props) => {
      const p = inOut(frame, duration, fps, 'snappy');
      const amount = (props.amount ?? 12) * p;
      const side = props.side ?? 'left';
      const horizontal = side === 'left' || side === 'right';
      const sign = side === 'left' || side === 'up' ? -1 : 1;
      // Zoom exato para a borda não entrar: deslocar d% exige escala 1 + 2d/100.
      return { scale: 1 + (amount * 2) / 100 + 0.01 * p, x: horizontal ? sign * amount : 0, y: horizontal ? 0 : sign * amount };
    },
  },
  breathe: {
    description: 'Aproxima e afasta bem devagar, como respiração. Mantém vivo um trecho longo e calmo.',
    schema: z.object({ amount: z.number().default(0.05), seconds: z.number().default(4).describe('Tempo de um ciclo') }),
    apply: (frame, duration, fps, props) => {
      const a = inOut(frame, duration, fps);
      return { scale: 1 + (props.amount ?? 0.05) * (0.5 - 0.5 * Math.cos((frame / fps / (props.seconds ?? 4)) * Math.PI * 2)) * a };
    },
  },
  nod: {
    sfx: 'pop-duplo',
    description: 'A câmera faz "sim" com a cabeça: dois mergulhos curtos. Concordar, confirmar, "isso mesmo".',
    schema: z.object({ amount: z.number().default(2.5) }),
    apply: (frame, _duration, fps, props) => {
      const s = frame / fps;
      const a = (props.amount ?? 2.5) * Math.exp(-s * 2.2) * (s < 0.9 ? 1 : 0);
      return { y: Math.abs(Math.sin(s * Math.PI * 2 / 0.45)) * a, scale: 1 + 0.06 * Math.exp(-s * 2.2) };
    },
  },
  shakeNo: {
    sfx: 'beep-erro',
    description: 'A câmera faz "não": vai e volta para os lados rápido. Negar, erro, "nada disso".',
    schema: z.object({ amount: z.number().default(2.5) }),
    apply: (frame, _duration, fps, props) => {
      const s = frame / fps;
      const decay = Math.exp(-s * 2.6);
      return { x: Math.sin(s * Math.PI * 2 * 4.5) * (props.amount ?? 2.5) * decay, scale: 1 + 0.07 * decay };
    },
  },
  vertigo: {
    sfx: 'suspense',
    description: 'Aproxima girando devagar, em espiral. Confusão, dúvida, a cabeça rodando.',
    schema: z.object({ degrees: z.number().default(10), zoom: z.number().default(1.35) }),
    apply: (frame, duration, _fps, props) => {
      const p = interpolate(frame, [0, duration - 8, duration], [0, 1, 0], clamp);
      return { rotate: p * (props.degrees ?? 10), scale: 1 + ((props.zoom ?? 1.35) - 1) * p };
    },
  },
  drop: {
    sfx: 'boom',
    description: 'A câmera despenca e bate, com um quique. Notícia pesada caindo, número que assusta.',
    schema: z.object({ amount: z.number().default(5) }),
    apply: (frame, _duration, fps, props) => {
      const s = frame / fps;
      const decay = Math.exp(-s * 5);
      return { y: Math.abs(Math.cos(s * 18)) * (props.amount ?? 5) * decay, scale: 1 + 0.14 * decay, rotate: Math.sin(s * 30) * 0.8 * decay };
    },
  },
  triplePunch: {
    sfx: 'obturador-triplo',
    description: 'Três zooms curtos em sequência, cada um mais fechado. "Olha, olha, OLHA." Ênfase máxima com humor.',
    schema: z.object({ zoom: z.number().default(1.4), gap: z.number().default(0.14).describe('Segundos entre os zooms') }),
    apply: (frame, duration, fps, props) => {
      const gap = (props.gap ?? 0.14) * fps;
      let level = 0;
      for (let i = 0; i < 3; i++) level += spring({ frame: frame - i * gap, fps, config: springs.snappy }) / 3;
      const s = 1 + ((props.zoom ?? 1.4) - 1) * level * (1 - spring({ frame: frame - (duration - 8), fps, config: springs.smooth }));
      return { scale: s, ...focus(s) };
    },
  },
  orbit: {
    description: 'A câmera faz um oito lento em volta do rosto. Mais presença que o balanço de mão, sem distrair.',
    schema: z.object({ amount: z.number().default(1.5).describe('Raio em % da tela'), seconds: z.number().default(5) }),
    apply: (frame, duration, fps, props) => {
      const a = (props.amount ?? 1.5) * inOut(frame, duration, fps);
      const w = (frame / fps / (props.seconds ?? 5)) * Math.PI * 2;
      return { scale: 1 + a * 0.035 + 0.01, x: Math.sin(w) * a, y: Math.sin(w * 2) * a * 0.5 };
    },
  },
};
