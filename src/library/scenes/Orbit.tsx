import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { FRAMES, TopShade, alpha, sceneFields } from './base';

export const orbitSchema = z.object({
  ...sceneFields,
  video: sceneFields.video.removeDefault().default('circulo').describe('Onde fica o seu vídeo enquanto o cenário aparece'),
  items: z.array(z.string()).min(1).max(6).describe('Nomes curtos que giram em volta de você (até 6)'),
  stagger: z.number().default(0.5).describe('Segundos entre um nome e outro; acompanhe a fala'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});
type Props = z.infer<typeof orbitSchema> & BaseMotionProps;

const CENTER_Y = FRAMES.circulo.y + FRAMES.circulo.h / 2;
const RAD = Math.PI / 180;
/**
 * Onde cada nome estaciona, no arco de cima (embaixo fica a legenda): três na borda do círculo,
 * os outros num arco mais alto.
 */
const SEATS = [
  { angle: 200, rx: 0.33, ry: 500 },
  { angle: 270, rx: 0.35, ry: 500 },
  { angle: 340, rx: 0.33, ry: 500 },
  { angle: 220, rx: 0.36, ry: 960 },
  { angle: 320, rx: 0.36, ry: 960 },
  { angle: 270, rx: 0.36, ry: 760 },
];

/** Anéis girando atrás do vídeo. */
export const Orbit: React.FC<Props> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  const cy = height * CENTER_Y;
  const glow = `radial-gradient(circle at 50% ${CENTER_Y * 100}%, ${t.colors.primary} 0%, ${alpha(t.colors.primary, 0.6)} 38%, ${alpha(t.colors.primary, 0.12)} 78%)`;
  return (
    <AbsoluteFill style={{ background: `${glow}, ${t.colors.bg}`, overflow: 'hidden' }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {[480, 600, 740, 900].map((r, i) => {
          const p = enter(frame, fps, i * 3, 'smooth');
          return (
            <circle
              key={r}
              cx={width / 2}
              cy={cy}
              r={r * interpolate(p, [0, 1], [0.6, 1])}
              fill="none"
              stroke={i % 2 ? t.colors.accent : t.colors.text}
              strokeWidth={i === 0 ? 8 : 4}
              strokeDasharray={i % 2 ? '4 34' : `${r * 1.1} ${r * 0.45}`}
              strokeLinecap="round"
              opacity={p * (0.95 - i * 0.14)}
              transform={`rotate(${(i % 2 ? -1 : 1) * frame * (1.5 - i * 0.25) * speed} ${width / 2} ${cy})`}
            />
          );
        })}
      </svg>
      <TopShade strength={0.4} />
    </AbsoluteFill>
  );
};

/** Nomes em órbita, na frente do vídeo. Cada um corre pela órbita e estaciona no seu lugar; nunca passa pelo rosto. */
export const OrbitFront: React.FC<Props> = ({ items, stagger = 0.5, speed = 1, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  const out = exit(frame, durationInFrames, 10);
  return (
    <AbsoluteFill>
      {items.map((item, i) => {
        const delay = 6 + i * stagger * fps;
        const p = enter(frame, fps, delay, 'snappy');
        const run = enter(frame, fps, delay, 'smooth');
        const seat = SEATS[i % SEATS.length];
        // Chega correndo 150 graus de órbita e depois balança de leve, sem sair do lugar.
        const a = (seat.angle - (1 - run) * 150 + Math.sin((frame * speed) / 26 + i * 1.7) * 4 * run) * RAD;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: width / 2 + Math.cos(a) * width * seat.rx,
              top: height * CENTER_Y + Math.sin(a) * seat.ry,
              transform: `translate(-50%,-50%) scale(${p * (1 - out)})`,
              padding: '22px 38px',
              borderRadius: 999,
              background: i % 2 ? t.colors.text : t.colors.accent,
              color: t.colors.bg,
              fontFamily: t.fonts.body,
              fontWeight: 900,
              fontSize: 52,
              whiteSpace: 'nowrap',
              boxShadow: '0 18px 40px rgba(0,0,0,0.5)',
            }}
          >
            {item}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
