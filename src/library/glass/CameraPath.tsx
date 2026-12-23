import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { motionBlur, MotionBlurDefs } from '../core/motion-blur';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { cardFields, CardBody, FocusText, GlassPanel, glassThemes, toneOf } from './card';
import { pressScale, TOGGLE_AT } from './GlassCard';
import { arrivals, cameraAt, poseBetween, stopPose } from './shape';

export const cameraPathSchema = z.object({
  stops: z
    .array(
      z.object({
        headline: z.string().default('').describe('Frase grande em cima do cartão, até 4 palavras'),
        at: z.number().min(0).default(0).describe('Segundos depois da entrada em que a câmera chega aqui: ponha na palavra falada. 0 = divide o tempo por igual'),
        ...cardFields,
      }),
    )
    .min(1)
    .describe('Paradas da câmera, em ordem (de 2 a 6)'),
  route: z.enum(['lado', 'descer', 'mergulho']).default('lado').describe('Para onde a câmera viaja: para o lado, para baixo ou para dentro'),
  travelSeconds: z.number().min(0.4).max(2.5).default(0.9).describe('Tempo da viagem entre duas paradas'),
  theme: z.enum(glassThemes).default('escuro'),
  background: z.string().default('').describe('Cor do fundo em #RRGGBB (vazio = do clima)'),
});
type Props = z.infer<typeof cameraPathSchema>;

const PERSPECTIVE = 1700;
/** Quanto a câmera recua no meio da viagem, para mostrar de onde veio e para onde vai. */
const PULL = 620;

/** Pontos de luz do fundo: x e y em fração da tela, tamanho em px e quanto acompanham a câmera. */
const LIGHTS = [
  { x: 0.15, y: 0.2, size: 900, follow: 0.1, color: 'primary' },
  { x: 0.9, y: 0.75, size: 1100, follow: 0.16, color: 'accent' },
  { x: 0.55, y: 1.05, size: 800, follow: 0.24, color: 'primary' },
] as const;

/** Momentos de som: uma viagem por troca de parada e o clique de cada chave. */
export const cameraPathCues = (props: Props, seconds: number) => {
  const arrive = arrivals(props.stops.map((s) => s.at), seconds, props.travelSeconds);
  return props.stops.flatMap((stop, i) => [
    ...(i ? [{ at: arrive[i] - props.travelSeconds / 2, sfx: 'whoosh-suave', peak: true }] : []),
    ...(stop.content === 'chave' ? [{ at: arrive[i] + TOGGLE_AT, sfx: 'chave' }] : []),
  ]);
};

/** Várias telas num mundo só: a câmera viaja de uma à outra sem corte. */
export const CameraPath: React.FC<Props & BaseMotionProps> = ({ stops, route, travelSeconds, theme, background, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tokens = useTokens();
  const tone = toneOf(theme, tokens);
  const arrive = arrivals(stops.map((s) => s.at), durationInFrames / fps, travelSeconds);
  const at = (f: number) => cameraAt(f / fps, arrive, travelSeconds);
  const s = at(frame);
  const cam = poseBetween(route, s);
  const before = poseBetween(route, at(frame - 1));
  // Meia volta do obturador: o rastro é metade do que a câmera andou neste quadro.
  const trail = { x: Math.abs(cam.x - before.x) / 4, y: Math.abs(cam.y - before.y) / 4 };
  const blur = motionBlur(trail.x >= trail.y ? 'x' : 'y', Math.max(trail.x, trail.y));
  const between = s - Math.floor(s);
  const pull = route === 'mergulho' ? 0 : PULL * Math.sin(Math.PI * between);
  // Nunca para de todo: um balanço lento mantém a profundidade viva enquanto se lê.
  const sway = Math.sin((frame / fps) * 0.7) * 3;
  const cardWidth = Math.min(900, width * 0.83);
  const bg = background || (theme === 'claro' ? '#EEF0F5' : '#07080D');
  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      <MotionBlurDefs />
      {LIGHTS.map((l, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: l.x * width - l.size / 2 - ((cam.x * l.follow) % (width * 0.5)),
            top: l.y * height - l.size / 2 - ((cam.y * l.follow) % (height * 0.3)),
            width: l.size,
            height: l.size,
            background: `radial-gradient(circle, ${tokens.colors[l.color]} 0%, transparent 68%)`,
            opacity: theme === 'claro' ? 0.16 : 0.24,
          }}
        />
      ))}
      <AbsoluteFill style={{ perspective: PERSPECTIVE, filter: blur }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transformStyle: 'preserve-3d',
            transform: `translateZ(${-pull}px) rotateZ(${-cam.rz}deg) rotateY(${sway - cam.ry * 0.55}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`,
          }}
        >
          {stops.map((stop, i) => {
            if (Math.abs(i - s) > 1.7) return null;
            const pose = stopPose(route, i);
            const { headline, at: _at, ...card } = stop;
            // O conteúdo acorda um pouco antes de a câmera firmar, para não parecer que esperou por ela.
            const local = frame - (i === 0 ? 0 : (arrive[i] - travelSeconds * 0.35) * fps);
            const tap = stop.content === 'chave' ? TOGGLE_AT + (i === 0 ? 0 : travelSeconds * 0.35) : null;
            // No mergulho a parada antiga passa pela câmera: some antes de estourar na tela.
            // A próxima só surge durante a viagem: parada atrás do vidro, ela atrapalharia a leitura.
            const passed = route === 'mergulho' ? Math.min(1, Math.max(0, i > s ? (1 - (i - s)) * 3 : 1 - (s - i) * 2.4)) : 1;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  width: cardWidth,
                  left: -cardWidth / 2,
                  opacity: passed,
                  fontFamily: tokens.fonts.body,
                  transform: `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg) translateY(-50%) scale(${pressScale(local, fps, tap)})`,
                }}
              >
                {headline ? (
                  <div style={{ marginBottom: 56 }}>
                    <FocusText text={headline} frame={local} size={100} color={tone.ink} />
                  </div>
                ) : null}
                <GlassPanel tone={tone} width={cardWidth} sheen={Math.min(1, Math.max(0, local / 40))}>
                  <CardBody card={card} tone={tone} frame={local} fps={fps} width={cardWidth} tapFrame={(tap ?? 0) * fps} />
                </GlassPanel>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
