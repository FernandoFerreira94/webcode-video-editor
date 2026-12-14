import { interpolate, spring } from 'remotion';
import { z } from 'zod';
import { springs } from '../core/motion';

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
