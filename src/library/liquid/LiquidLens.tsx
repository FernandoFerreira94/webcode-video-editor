import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { LiquidGlass } from './LiquidGlass';
import { lensAt, stretch } from './shape';

export const liquidLensSchema = z.object({
  stops: z
    .array(
      z.object({
        x: z.number().min(0).max(1).default(0.5),
        y: z.number().min(0).max(1).default(0.5),
        at: z.number().min(0).default(0).describe('Segundos depois da entrada em que a lente chega aqui: ponha na palavra que fala deste ponto'),
      }),
    )
    .min(1)
    .describe('Pontos que a lente mostra, em ordem. Ela viaja de um ao outro'),
  shape: z.enum(['circulo', 'pilula']).default('circulo').describe('circulo = lupa redonda; pilula = deitada, para uma linha de texto ou um botão'),
  size: z.number().min(160).max(900).default(420).describe('Largura da lente, em px de um vídeo de 1080'),
  zoom: z.number().min(1).max(1.8).default(1.4).describe('Quanto aumenta o que está atrás (1 = só o vidro)'),
  travelSeconds: z.number().min(0.2).max(2).default(0.7).describe('Tempo da viagem entre dois pontos'),
});
type Props = z.infer<typeof liquidLensSchema>;

export const liquidLensCues = (props: Props) =>
  [...props.stops].sort((a, b) => a.at - b.at).slice(1).map((s) => ({ at: Math.max(0, s.at - props.travelSeconds / 2), sfx: 'swish' }));

/** Lente de vidro que passeia pela tela e aumenta o que está embaixo dela. */
export const LiquidLens: React.FC<Props & BaseMotionProps> = ({ stops, shape, size, zoom, travelSeconds, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const at = (f: number) => lensAt(stops, f / fps, travelSeconds);
  const [pos, last] = [at(frame), at(frame - 1)];
  const { sx, sy } = stretch((pos.x - last.x) * width, (pos.y - last.y) * height);
  const show = enter(frame, fps, 0, 'bouncy') * (1 - exit(frame, durationInFrames, 9));
  const base = (size * width) / 1080;
  const [w, h] = [base * sx * show, base * (shape === 'pilula' ? 0.46 : 1) * sy * show];
  // Com a curva tão funda quanto o raio, a inclinação cresce por igual do meio à borda: é o que aumenta a imagem.
  const reach = Math.min(w, h) / 2;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: pos.x * width - w / 2, top: pos.y * height - h / 2, width: w, height: h }}>
        <LiquidGlass width={w} height={h} drops={[{ x: 0, y: 0, w, h, r: h / 2 }]} depth={reach * 0.9} bend={-reach * 2.4 * (1 - 1 / zoom)} frost={0} smooth={0.8} prism={0} tintAmount={0.03} shadow={0.42} />
      </div>
    </AbsoluteFill>
  );
};
