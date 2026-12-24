import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { enter, exit } from '../core/motion';
import { alpha } from '../scenes/base';
import { WEBCODE as W } from './colors';

/** Peças comuns da WebCode: o fundo de neon e a moldura de vidro escuro com a borda de luz. */

/** Fundo da marca: luzes azul e magenta, chão fino em perspectiva com faíscas correndo, e poeira de luz. */
export const NeonBackdrop: React.FC<{ speed?: number; horizon?: number; floor?: boolean }> = ({ speed = 1, horizon = 0.62, floor = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = (frame / fps) * speed;
  const hy = height * horizon;
  const deep = height - hy;
  const lanes = Array.from({ length: 15 }, (_, i) => i - 7);
  // Chão em projeção simples: t = 0 no horizonte, 1 na base da tela.
  const laneX = (lane: number, t: number) => width / 2 + lane * (34 + 300 * t);
  return (
    <AbsoluteFill style={{ background: W.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 80% 36% at ${20 + Math.sin(s * 0.8) * 12}% ${horizon * 92}%, ${alpha(W.blue, 0.55)}, transparent)`,
            `radial-gradient(ellipse 70% 34% at ${84 + Math.cos(s * 0.7) * 10}% ${horizon * 78}%, ${alpha(W.magenta, 0.34)}, transparent)`,
            `radial-gradient(ellipse 95% 34% at 50% ${4 + Math.sin(s) * 4}%, ${alpha(W.violet, 0.42)}, transparent)`,
          ].join(','),
        }}
      />
      {floor ? (
        <>
          <svg width={width} height={deep} style={{ position: 'absolute', left: 0, top: hy, maskImage: 'linear-gradient(180deg, transparent 2%, #000 34%, #000 60%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent 2%, #000 34%, #000 60%, transparent)' }}>
            {lanes.map((l) => (
              <line key={l} x1={laneX(l, 0)} y1={0} x2={laneX(l, 1)} y2={deep} stroke="#6C7BFF" strokeWidth={2} opacity={0.42} />
            ))}
            {Array.from({ length: 11 }, (_, i) => {
              const t = (((i + s * 1.1) % 11) / 11) ** 2.4;
              return <line key={i} x1={0} x2={width} y1={t * deep} y2={t * deep} stroke="#A06BFF" strokeWidth={1 + t * 2.5} opacity={0.12 + t * 0.4} />;
            })}
            {/* Faíscas correndo pelas linhas, na direção da câmera */}
            {lanes.filter((l) => l % 2).map((l, i) => {
              const life = (s * 0.55 + random(`faisca-${l}`)) % 1;
              const a = life ** 2;
              const b = Math.min(1, a + 0.03 + a * 0.16);
              return <line key={l} x1={laneX(l, a)} y1={a * deep} x2={laneX(l, b)} y2={b * deep} stroke={i % 2 ? '#FF9BFF' : '#8BDCFF'} strokeWidth={2 + a * 7} strokeLinecap="round" opacity={Math.sin(life * Math.PI)} />;
            })}
          </svg>
          <div style={{ position: 'absolute', left: 0, right: 0, top: hy - 60, height: 120, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(W.violet, 0.7)}, transparent)` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: hy, height: 3, background: `linear-gradient(90deg, transparent 4%, ${W.cyan}, #fff, ${W.magenta}, transparent 96%)`, opacity: 0.8 }} />
        </>
      ) : null}
      {Array.from({ length: 46 }, (_, i) => {
        const size = 3 + random(`po-s${i}`) * 7;
        const y = (random(`po-y${i}`) * 1.1 - ((s * (0.02 + size * 0.006)) % 1.1) + 1.1) % 1.1;
        return (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: `${random(`po-x${i}`) * 100}%`,
              top: `${y * 100 - 5}%`,
              width: size,
              height: size,
              borderRadius: 9,
              background: i % 3 ? '#B9C6FF' : W.magenta,
              opacity: 0.2 + 0.5 * Math.abs(Math.sin(s * 1.6 + i)),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Três bolinhas do topo da janela. */
export const WindowDots: React.FC = () => (
  <>
    {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
      <span key={c} style={{ width: 22, height: 22, borderRadius: 22, background: c, flexShrink: 0 }} />
    ))}
  </>
);

/**
 * Janela que sobe deitada e se levanta, com a luz da marca girando na borda. Centralizada na tela.
 * `from` é de onde ela vem, em px: negativo desce de cima, para não passar na frente do rosto.
 * `outside` fica preso à janela, mas por fora do recorte (selo, celular, cursor).
 */
export const NeonFrame: React.FC<{ width: number; height: number; durationInFrames: number; children: React.ReactNode; outside?: React.ReactNode; lift?: number; from?: number }> = ({
  width: w,
  height: h,
  durationInFrames,
  children,
  outside,
  lift = 0,
  from = 500,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const tilt = Math.sin(frame / 30);
  return (
    <AbsoluteFill style={{ perspective: 1900, opacity: 1 - out }}>
      <div
        style={{
          position: 'absolute',
          left: (width - w) / 2,
          top: (height - h) / 2 - lift,
          width: w,
          height: h,
          transformStyle: 'preserve-3d',
          transform: `translateY(${(1 - p) * from - out * 50}px) rotateX(${(1 - p) * 50 + tilt * 2}deg) rotateY(${(1 - p) * 28 - 5 + tilt * 4}deg) scale(${0.8 + p * 0.2})`,
        }}
      >
        <div style={{ position: 'absolute', inset: -5, borderRadius: 43, background: `conic-gradient(from ${frame * 5}deg, ${W.cyan}, ${W.blue}, ${alpha(W.violet, 0.25)}, ${W.magenta}, ${alpha(W.violet, 0.25)}, ${W.cyan})`, boxShadow: `0 50px 120px ${alpha(W.violet, 0.55)}` }} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 38, overflow: 'hidden', background: 'linear-gradient(160deg, #17132E, #0A0817)' }}>{children}</div>
        {outside}
      </div>
    </AbsoluteFill>
  );
};
