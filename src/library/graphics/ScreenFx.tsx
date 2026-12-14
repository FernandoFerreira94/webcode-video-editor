import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01 } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import type { StyleTokens } from '../core/tokens';

export const screenFxKinds = [
  'vinheta',
  'grao',
  'letterbox',
  'scanlines',
  'cor',
  'flicker',
  'poeira',
  'bokeh',
  'neve',
  'chuva',
  'raios',
  'vhs',
  'moldura',
  'brilho',
] as const;

export const screenFxSchema = z.object({
  kind: z
    .enum(screenFxKinds)
    .describe(
      'vinheta (bordas escuras), grao (filme), letterbox (barras de cinema), scanlines (TV antiga), cor (tinge com a marca), flicker (luz piscando), poeira, bokeh (luzes desfocadas), neve, chuva, raios (feixes de luz), vhs, moldura, brilho (clarão num canto)',
    ),
  intensity: z.number().min(0).max(2).default(1),
  color: z.enum(['primary', 'accent', 'text', 'bg']).default('accent').describe('Usada por cor, bokeh, raios, moldura e brilho'),
});

type FxProps = { frame: number; fps: number; k: number; color: string; t: StyleTokens };

const Particles: React.FC<{ n: number; id: string; render: (i: number, r: (salt: string) => number) => React.CSSProperties }> = ({ n, id, render }) => (
  <>
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} style={{ position: 'absolute', ...render(i, (salt) => random(`${id}${salt}${i}`)) }} />
    ))}
  </>
);

/** Volta de 0 a 1 em laço, com velocidade e fase próprias de cada partícula. */
const loop = (seconds: number, speed: number, phase: number) => (seconds * speed + phase) % 1;

const fx: Record<(typeof screenFxKinds)[number], React.FC<FxProps>> = {
  vinheta: ({ k }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 62% at 50% 45%, transparent 45%, rgba(0,0,0,${0.75 * Math.min(1, k)}) 100%)` }} />,
  grao: ({ frame, k }) => (
    <AbsoluteFill style={{ opacity: 0.22 * k, mixBlendMode: 'overlay' }}>
      <svg width="100%" height="100%">
        <filter id="screenfx-grain">
          {/* A semente muda a cada 2 quadros: o grão "ferve" como película. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(frame / 2) % 60} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#screenfx-grain)" />
      </svg>
    </AbsoluteFill>
  ),
  letterbox: ({ k }) => (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: `${9 * k}%`, background: '#000' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${9 * k}%`, background: '#000' }} />
    </AbsoluteFill>
  ),
  scanlines: ({ frame, k }) => (
    <AbsoluteFill
      style={{
        opacity: 0.35 * k,
        background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0 3px, transparent 3px 8px)',
        backgroundPositionY: frame * 2,
      }}
    />
  ),
  cor: ({ k, color }) => <AbsoluteFill style={{ background: color, mixBlendMode: 'soft-light', opacity: 0.6 * Math.min(1, k) }} />,
  flicker: ({ frame, k }) => (
    <AbsoluteFill style={{ background: '#000', opacity: (0.08 + 0.22 * random(`fl${Math.floor(frame / 2)}`) * (random(`fk${Math.floor(frame / 9)}`) > 0.6 ? 1 : 0.2)) * k }} />
  ),
  poeira: ({ frame, fps, k }) => (
    <AbsoluteFill style={{ opacity: Math.min(1, k) }}>
      <Particles
        n={Math.round(40 * k)}
        id="po"
        render={(i, r) => {
          const p = loop(frame / fps, 0.03 + r('s') * 0.05, r('p'));
          const size = 3 + r('z') * 7;
          return {
            left: `${(r('x') * 100 + Math.sin(frame / 40 + i) * 3) % 100}%`,
            top: `${100 - p * 110}%`,
            width: size,
            height: size,
            borderRadius: '50%',
            background: '#fff',
            opacity: 0.15 + r('o') * 0.5,
            filter: `blur(${r('b') * 2}px)`,
          };
        }}
      />
    </AbsoluteFill>
  ),
  bokeh: ({ frame, fps, k, color }) => (
    <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: Math.min(1, k) }}>
      <Particles
        n={Math.round(14 * k)}
        id="bo"
        render={(i, r) => {
          const size = 120 + r('z') * 260;
          return {
            left: `${r('x') * 100 + Math.sin(frame / fps / 3 + i) * 4}%`,
            top: `${r('y') * 100 + Math.cos(frame / fps / 4 + i * 2) * 3}%`,
            width: size,
            height: size,
            marginLeft: -size / 2,
            marginTop: -size / 2,
            borderRadius: '50%',
            background: i % 3 ? color : '#fff',
            opacity: (0.1 + r('o') * 0.22) * (0.7 + 0.3 * Math.sin(frame / 12 + i)),
            filter: 'blur(14px)',
          };
        }}
      />
    </AbsoluteFill>
  ),
  neve: ({ frame, fps, k }) => (
    <AbsoluteFill>
      <Particles
        n={Math.round(60 * k)}
        id="ne"
        render={(i, r) => {
          const p = loop(frame / fps, 0.12 + r('s') * 0.16, r('p'));
          const size = 6 + r('z') * 16;
          return {
            left: `${r('x') * 100 + Math.sin(frame / 20 + i) * 2}%`,
            top: `${p * 110 - 5}%`,
            width: size,
            height: size,
            borderRadius: '50%',
            background: '#fff',
            opacity: 0.5 + r('o') * 0.5,
            filter: `blur(${r('b') * 3}px)`,
          };
        }}
      />
    </AbsoluteFill>
  ),
  chuva: ({ frame, fps, k }) => (
    <AbsoluteFill style={{ transform: 'rotate(8deg) scale(1.2)' }}>
      <Particles
        n={Math.round(90 * k)}
        id="ch"
        render={(_i, r) => ({
          left: `${r('x') * 100}%`,
          top: `${loop(frame / fps, 1.2 + r('s') * 0.9, r('p')) * 120 - 10}%`,
          width: 3,
          height: 60 + r('z') * 90,
          background: 'linear-gradient(180deg, transparent, rgba(220,235,255,0.75))',
          opacity: 0.3 + r('o') * 0.5,
        })}
      />
    </AbsoluteFill>
  ),
  raios: ({ frame, k, color }) => (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen',
        opacity: (0.45 + 0.1 * Math.sin(frame / 20)) * Math.min(1, k),
        background: `repeating-conic-gradient(from ${150 + Math.sin(frame / 45) * 6}deg at 85% -10%, ${color} 0deg 3deg, transparent 3deg 9deg, #fff 9deg 10deg, transparent 10deg 17deg)`,
        maskImage: 'radial-gradient(circle at 85% -10%, #000 10%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(circle at 85% -10%, #000 10%, transparent 75%)',
        filter: 'blur(10px)',
      }}
    />
  ),
  vhs: ({ frame, k }) => {
    const band = (frame * 9) % 2200 - 140;
    return (
      <AbsoluteFill style={{ opacity: Math.min(1, k) }}>
        <AbsoluteFill style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0 2px, transparent 2px 6px)' }} />
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(255,0,80,0.12), transparent 30%, transparent 70%, rgba(0,200,255,0.12))' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: band, height: 110, background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.28), transparent)', filter: 'blur(3px)' }} />
        <div style={{ position: 'absolute', left: 50, top: 70, fontFamily: 'monospace', fontWeight: 700, fontSize: 46, color: '#fff', textShadow: '3px 0 rgba(255,0,80,0.8), -3px 0 rgba(0,200,255,0.8)' }}>
          {Math.floor(frame / 15) % 2 ? '● REC' : '  REC'}
        </div>
      </AbsoluteFill>
    );
  },
  moldura: ({ k, color }) => <AbsoluteFill style={{ boxShadow: `inset 0 0 0 ${26 * k}px ${color}`, borderRadius: 0 }} />,
  brilho: ({ frame, k, color }) => (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen',
        opacity: (0.7 + 0.15 * Math.sin(frame / 14)) * Math.min(1, k),
        background: `radial-gradient(circle at 88% 8%, #fff 0%, ${color} 12%, transparent 42%), radial-gradient(circle at 30% 62%, ${color}55 0%, transparent 9%), radial-gradient(circle at 16% 80%, #ffffff44 0%, transparent 6%)`,
      }}
    />
  ),
};

/** Efeito de imagem sobre o vídeo inteiro (vinheta, grão, chuva, VHS...). Entra e sai com fade. */
export const ScreenFx: React.FC<z.infer<typeof screenFxSchema> & BaseMotionProps> = ({ kind, intensity = 1, color = 'accent', durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const Fx = fx[kind];
  if (!Fx) return null;
  const fade = interpolate(frame, [0, 8, durationInFrames - 8, durationInFrames], [0, 1, 1, 0], clamp01);
  return (
    <AbsoluteFill style={{ opacity: fade, pointerEvents: 'none', overflow: 'hidden' }}>
      <Fx frame={frame} fps={fps} k={intensity} color={t.colors[color] ?? t.colors.accent} t={t} />
    </AbsoluteFill>
  );
};
