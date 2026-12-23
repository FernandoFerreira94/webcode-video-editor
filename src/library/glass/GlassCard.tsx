import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { cardFields, CardBody, GlassPanel } from './card';
import { glassThemes, themeHelp, toneOf } from './materials';

/** Quando a chave liga, se ninguém disser: dá tempo de ler a frase antes. */
export const TOGGLE_AT = 0.9;

export const glassCardSchema = z.object({
  ...cardFields,
  theme: z.enum(glassThemes).default('escuro').describe(themeHelp),
  y: z.number().min(0).max(1).default(0.62).describe('Altura do meio do cartão, de 0 (topo) a 1 (base). A legenda costuma ficar em 0.7'),
  tilt: z.number().min(0).max(30).default(10).describe('Inclinação em 3D na chegada, em graus; termina quase de frente'),
  tapAt: z.number().min(0).default(0).describe('Segundos depois da entrada em que o cartão é tocado: afunda e faz som de clique. 0 = sem toque (a chave liga sozinha em 0,9 s)'),
});

type Props = z.infer<typeof glassCardSchema>;

/** Segundo do toque, ou null. A chave sempre é tocada: é o que ela tem para mostrar. */
export const tapTime = (props: Pick<Props, 'content' | 'tapAt'>) => (props.tapAt > 0 ? props.tapAt : props.content === 'chave' ? TOGGLE_AT : null);

/** Afunda e volta em volta do toque: 1 → 0,96 → 1. */
export const pressScale = (frame: number, fps: number, tap: number | null) =>
  tap === null ? 1 : 1 - 0.04 * Math.exp(-Math.pow((frame - tap * fps) / 3, 2));

export const GlassCard: React.FC<Props & BaseMotionProps> = ({ theme, y, tilt, tapAt, durationInFrames, ...card }) => {
  const frame = useCurrentFrame();
  const { fps, width: screen } = useVideoConfig();
  const tone = toneOf(theme, useTokens());
  const tap = tapTime({ content: card.content, tapAt });
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 9);
  const life = frame / Math.max(1, durationInFrames);
  const width = Math.min(920, screen * 0.86);
  const scale = interpolate(p, [0, 1], [0.86, 1]) * (1 - 0.06 * out) * pressScale(frame, fps, tap);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: (screen - width) / 2, top: `${y * 100}%`, transform: 'translateY(-50%)', fontFamily: useTokens().fonts.body }}>
        <GlassPanel
          tone={tone}
          width={width}
          sheen={interpolate(frame, [4, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
          style={{
            opacity: Math.min(1, p * 1.6) * (1 - out),
            transform: `perspective(1600px) translateY(${(1 - p) * 190 - 36 * out}px) rotateX(${(1 - p) * tilt * 1.6}deg) rotateY(${interpolate(life, [0, 1], [-tilt * 0.35, tilt * 0.25])}deg) scale(${scale})`,
          }}
        >
          <CardBody card={card} tone={tone} frame={frame - 5} fps={fps} width={width} tapFrame={(tap ?? 0) * fps - 5} />
        </GlassPanel>
      </div>
    </AbsoluteFill>
  );
};
