import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { motionBlur, MotionBlurDefs } from '../core/motion-blur';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { cardFields, CardBody, FocusText, GlassPanel } from './card';
import { pressScale, TOGGLE_AT } from './GlassCard';
import { Backdrop, glassThemes, themeHelp, toneOf } from './materials';
import { arrivals, cameraAt, ORBIT, poseBetween, routes, stopPose } from './shape';

export const cameraPathSchema = z.object({
  stops: z
    .array(
      z.object({
        headline: z.string().default('').describe('Frase grande em cima do cartão, até 4 palavras. *Assim* destaca'),
        at: z.number().min(0).default(0).describe('Segundos depois da entrada em que a câmera chega aqui: ponha na palavra falada. 0 = divide o tempo por igual'),
        ...cardFields,
      }),
    )
    .min(1)
    .describe('Paradas da câmera, em ordem (de 2 a 6)'),
  route: z.enum(routes).default('lado').describe('Para onde a câmera viaja: lado, descer, subir, diagonal, mergulho (para dentro) ou orbita (as telas numa roda)'),
  travelSeconds: z.number().min(0.4).max(2.5).default(0.9).describe('Tempo da viagem entre duas paradas'),
  theme: z.enum(glassThemes).default('escuro').describe(themeHelp),
  background: z.string().default('').describe('Cor do fundo em #RRGGBB (vazio = do acabamento)'),
});
type Props = z.infer<typeof cameraPathSchema>;

const PERSPECTIVE = 1700;
/** Quanto a câmera recua no meio da viagem, para mostrar de onde veio e para onde vai. */
const PULL = 620;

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
  // Um filtro em volta cegaria o vidro líquido, que precisa enxergar o fundo o tempo todo.
  const blur = tone.liquid ? undefined : motionBlur(trail.x >= trail.y ? 'x' : 'y', Math.max(trail.x, trail.y));
  const between = s - Math.floor(s);
  const orbit = route === 'orbita';
  const pull = route === 'mergulho' ? 0 : PULL * Math.sin(Math.PI * between);
  // Nunca para de todo: um balanço lento mantém a profundidade viva enquanto se lê.
  const sway = Math.sin((frame / fps) * 0.7) * 3;
  const cardWidth = Math.min(900, width * 0.83);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <MotionBlurDefs />
      <Backdrop theme={theme} background={background} x={cam.x} y={cam.y} />
      <AbsoluteFill style={{ perspective: PERSPECTIVE, filter: blur }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transformStyle: 'preserve-3d',
            transform: orbit
              ? `translateZ(${-pull * 0.6 - ORBIT.radius}px) rotateX(${sway * 0.3}deg) rotateY(${sway * 0.35 - cam.ry}deg)`
              : `translateZ(${-pull}px) rotateZ(${-cam.rz}deg) rotateY(${sway - cam.ry * 0.55}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`,
          }}
        >
          {stops.map((stop, i) => {
            if (Math.abs(i - s) > (orbit ? 1.3 : 1.7)) return null;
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
                  fontFamily: tokens.fonts.body,
                  transform: `${orbit ? `rotateY(${pose.ry}deg) translateZ(${ORBIT.radius}px)` : `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg)`} translateY(-50%) scale(${pressScale(local, fps, tap)})`,
                }}
              >
                {headline ? (
                  <div style={{ marginBottom: 56, opacity: passed }}>
                    <FocusText text={headline} frame={local} tone={tone} />
                  </div>
                ) : null}
                <GlassPanel tone={tone} width={cardWidth} sheen={Math.min(1, Math.max(0, local / 40))} style={{ opacity: passed }}>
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
