import { Easing, interpolate, spring } from 'remotion';
import { z } from 'zod';
import { springs } from '../core/motion';
import { extraCameraMoves } from './extra';

/**
 * Movimentos de câmera sobre o vídeo bruto (o rosto).
 * Cada um devolve escala e deslocamento; o renderizador soma todos os ativos.
 */
export type CameraState = { scale: number; x: number; y: number; rotate: number };

export type CameraDef = {
  description: string;
  schema: z.ZodTypeAny;
  /** frame relativo ao início do movimento; duration em quadros */
  apply: (frame: number, duration: number, fps: number, props: any) => Partial<CameraState>;
  sfx?: string;
};

const inOut = (frame: number, duration: number, fps: number, preset: keyof typeof springs = 'snappy') => {
  const pin = spring({ frame, fps, config: springs[preset] });
  const pout = spring({ frame: frame - (duration - 8), fps, config: springs.smooth });
  return Math.max(0, pin - pout);
};

export const cameraMoves: Record<string, CameraDef> = {
  punchZoom: {
    sfx: 'bass-drop',
    description: 'Zoom rápido no rosto para dar ênfase a uma frase. Segura e volta no fim.',
    schema: z.object({
      zoom: z.number().default(1.25),
      focusX: z.number().default(0.5).describe('Ponto de foco 0 a 1 (horizontal)'),
      focusY: z.number().default(0.38).describe('Ponto de foco 0 a 1 (vertical); rosto costuma estar perto de 0.35'),
    }),
    apply: (frame, duration, fps, props) => {
      const p = inOut(frame, duration, fps, 'snappy');
      const zoom = props.zoom ?? 1.25;
      const s = 1 + (zoom - 1) * p;
      return {
        scale: s,
        x: (0.5 - (props.focusX ?? 0.5)) * 100 * (s - 1),
        y: (0.5 - (props.focusY ?? 0.38)) * 100 * (s - 1),
      };
    },
  },
  slowPush: {
    description: 'Aproximação lenta e contínua. Dá peso a um trecho mais sério ou emocional.',
    schema: z.object({ zoom: z.number().default(1.12) }),
    apply: (frame, duration, _fps, props) => ({
      scale: interpolate(frame, [0, duration], [1, Number(props.zoom ?? 1.12)], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    }),
  },
  shake: {
    sfx: 'impact',
    description: 'Tremida de câmera curta, para impacto ou susto.',
    schema: z.object({ intensity: z.number().default(10) }),
    apply: (frame, duration, _fps, props) => {
      const decay = Math.max(0, 1 - frame / Math.max(1, duration));
      const i = (props.intensity ?? 10) * decay;
      return { x: Math.sin(frame * 2.3) * i * 0.1, y: Math.cos(frame * 2.9) * i * 0.1, rotate: Math.sin(frame * 1.7) * i * 0.05 };
    },
  },
  tilt: {
    description: 'Inclinação leve com zoom, estilo câmera na mão. Bom para piadas ou ironia.',
    schema: z.object({ degrees: z.number().default(4), zoom: z.number().default(1.1) }),
    apply: (frame, duration, fps, props) => {
      const p = inOut(frame, duration, fps, 'bouncy');
      return { rotate: (props.degrees ?? 4) * p, scale: 1 + ((props.zoom ?? 1.1) - 1) * p };
    },
  },
  zoomOut: {
    sfx: 'whoosh-grave',
    description: 'Começa fechado no rosto e abre até o enquadramento normal. Para revelar o contexto ou relaxar depois de uma frase tensa.',
    schema: z.object({ zoom: z.number().default(1.3).describe('Zoom inicial'), focusY: z.number().default(0.38) }),
    apply: (frame, duration, _fps, props) => {
      const p = interpolate(frame, [0, duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
      const s = 1 + ((props.zoom ?? 1.3) - 1) * (1 - p);
      return { scale: s, y: (0.5 - (props.focusY ?? 0.38)) * 100 * (s - 1) };
    },
  },
  drift: {
    description: 'Deslize lateral lento com leve zoom, como câmera em trilho. Dá vida a um trecho longo sem chamar atenção.',
    schema: z.object({ direction: z.enum(['left', 'right']).default('right'), amount: z.number().default(3).describe('Deslocamento em % da tela') }),
    apply: (frame, duration, fps, props) => {
      const p = interpolate(frame, [0, duration], [-1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const amount = props.amount ?? 3;
      // O zoom cobre o deslocamento: sem ele a borda do vídeo apareceria.
      const cover = inOut(frame, duration, fps, 'smooth');
      return { scale: 1 + (amount / 50 + 0.02) * cover, x: (props.direction === 'left' ? -1 : 1) * p * amount * cover };
    },
  },
  pulse: {
    sfx: 'heartbeat',
    description: 'Pulso duplo, como batida de coração, repetindo. Para suspense, expectativa ou contagem.',
    schema: z.object({ strength: z.number().default(0.05), bpm: z.number().default(72) }),
    apply: (frame, _duration, fps, props) => {
      const beat = ((frame / fps) * (props.bpm ?? 72)) / 60;
      const t = beat - Math.floor(beat);
      const hit = (at: number, w: number) => Math.exp(-Math.pow((t - at) / w, 2));
      return { scale: 1 + (props.strength ?? 0.05) * (hit(0.06, 0.05) + 0.6 * hit(0.3, 0.06)) };
    },
  },
  handheld: {
    description: 'Balanço orgânico de câmera na mão, contínuo e sutil. Deixa o vídeo menos "tripé", com cara de bastidor.',
    schema: z.object({ amount: z.number().default(1).describe('Intensidade (1 = sutil)') }),
    apply: (frame, duration, fps, props) => {
      const s = frame / fps;
      const a = (props.amount ?? 1) * inOut(frame, duration, fps, 'smooth');
      // Senos de frequências que não se alinham: o movimento não se repete à vista.
      return {
        scale: 1 + 0.04 * a,
        x: (Math.sin(s * 1.3) + 0.5 * Math.sin(s * 2.9 + 1)) * 0.5 * a,
        y: (Math.sin(s * 1.7 + 2) + 0.5 * Math.sin(s * 3.7)) * 0.4 * a,
        rotate: Math.sin(s * 1.1 + 0.5) * 0.35 * a,
      };
    },
  },
  ...extraCameraMoves,
};

/** Soma vários movimentos ativos num estado final. x/y em % da tela. */
export const combineCamera = (states: Partial<CameraState>[]): CameraState =>
  states.reduce<CameraState>(
    (acc, s) => ({
      scale: acc.scale * (s.scale ?? 1),
      x: acc.x + (s.x ?? 0),
      y: acc.y + (s.y ?? 0),
      rotate: acc.rotate + (s.rotate ?? 0),
    }),
    { scale: 1, x: 0, y: 0, rotate: 0 },
  );
