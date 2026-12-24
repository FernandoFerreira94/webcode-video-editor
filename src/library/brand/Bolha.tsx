import React, { useId } from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp01 } from '../core/motion';
import { BUBBLY as C } from './colors';

/**
 * Bolha, a mascote da Bubbly: mesmo desenho do app (src/components/brand/Mascot.tsx no repositório da Bubbly),
 * com a animação calculada pelo quadro em vez de CSS.
 */
export const BOLHA_MOODS = ['normal', 'feliz', 'piscadinha', 'pensando', 'surpresa', 'timida', 'triste'] as const;
export type BolhaMood = (typeof BOLHA_MOODS)[number];

const BODY = [
  [158.4, 274.4, 81.6],
  [321.6, 281.2, 74.8],
  [240, 206.4, 102],
  [240, 308.4, 81.6],
] as const;
const RIM = [C.primary, C.lilac, C.pink, C.rose, C.violet];
const HAPPY_L = 'M185.96 255.83A18 18 0 0 1 218.04 255.83';
const HAPPY_R = 'M261.96 255.83A18 18 0 0 1 294.04 255.83';
const line = { fill: 'none', stroke: C.eye, strokeLinecap: 'round' } as const;

/** Altura dividida pela largura do desenho. */
export const BOLHA_RATIO = 305 / 340;

/** Piscada a cada ~3 s: 1 = olho aberto, 0.08 = fechado. */
const blinkAt = (seconds: number) => {
  const s = (seconds + 1.1) % 3.1;
  return interpolate(s, [2.8, 2.88, 2.94, 3.04], [1, 0.08, 0.08, 1], clamp01);
};

export const Bolha: React.FC<{
  size: number;
  mood?: BolhaMood;
  /** Para onde olha, em unidades do desenho (até ~12). */
  look?: readonly [number, number];
  /** Força do balanço de gelatina. */
  wobble?: number;
  /** Boca abrindo e fechando, como se falasse. */
  talking?: boolean;
  /** Gorro de Natal do app (SeasonAccessory.tsx): sempre vermelho. */
  hat?: boolean;
}> = ({ size, mood = 'normal', look = [0, 0], wobble = 1, talking = false, hat = false }) => {
  const id = useId();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const url = (k: string) => `url(#${id}${k})`;
  const circles = (grow: number) =>
    BODY.map(([cx, cy, r], i) => (
      <circle
        key={i}
        cx={cx + Math.sin(s * 3.1 + i * 1.9) * 2.6 * wobble}
        cy={cy + Math.cos(s * 2.7 + i * 2.3) * 2.6 * wobble}
        r={r + grow + Math.sin(s * 3.7 + i * 1.3) * 1.8 * wobble}
      />
    ));

  const eye = (cx: number) => (
    <g transform={`translate(${cx} 254) scale(1 ${blinkAt(s)}) translate(${-cx} -254)`}>
      <ellipse cx={cx} cy={254} rx={16} ry={25} fill={url('e')} />
      <path d={`M${cx - 13} 262.75A13 13.75 0 0 0 ${cx + 13} 262.75`} fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.35} />
      <ellipse cx={cx - 5} cy={243} rx={7} ry={9.5} fill="#fff" />
      <circle cx={cx + 6} cy={266} r={3.4} fill="#fff" opacity={0.9} />
    </g>
  );
  const eyes = (
    <>
      {eye(202)}
      {eye(278)}
    </>
  );
  let face: React.ReactNode = eyes;
  let mouth: React.ReactNode = <path d="M249.7 293.05A12 12 0 0 1 230.3 293.05" {...line} strokeWidth={6} />;
  if (mood === 'feliz') face = <path d={HAPPY_L + HAPPY_R} {...line} strokeWidth={11} />;
  if (mood === 'piscadinha')
    face = (
      <>
        {eye(202)}
        <path d={HAPPY_R} {...line} strokeWidth={11} />
      </>
    );
  if (mood === 'pensando') {
    const glow = 0.75 + Math.sin(s * 5) * 0.25;
    face = [202, 278].map((cx) => (
      <g key={cx} opacity={glow}>
        <ellipse cx={cx} cy={254} rx={16} ry={25} fill={url('r')} />
        <ellipse cx={cx - 3} cy={247} rx={3.5} ry={7} fill="#fff" opacity={0.85} />
      </g>
    ));
    mouth = null;
  }
  if (mood === 'surpresa') {
    face = (
      <>
        {eyes}
        <path d="M182 220Q202 204 222 220M258 220Q278 204 298 220" {...line} strokeWidth={10} />
      </>
    );
    mouth = <ellipse cx={240} cy={302} rx={13} ry={16} fill={C.eye} />;
  }
  if (mood === 'triste') {
    face = (
      <>
        {eyes}
        <path d="M180 224L214 210M300 224L266 210" {...line} strokeWidth={10} />
        <path d="M300 262C316 284 316 304 300 304C284 304 284 284 300 262Z" fill="#4C9BFF" />
      </>
    );
    mouth = <path d="M226 304A20 20 0 0 1 254 304" {...line} strokeWidth={10} />;
  }
  if (mood === 'timida') {
    face = (
      <>
        <path d="M215.37 256.81A15 15 0 0 1 188.63 256.81M291.37 256.81A15 15 0 0 1 264.63 256.81" {...line} strokeWidth={8} />
        <g fill={C.lilac}>
          <ellipse cx={196} cy={262} rx={26} ry={20} transform="rotate(-17 196 262)" />
          <ellipse cx={284} cy={262} rx={26} ry={20} transform="rotate(17 284 262)" />
        </g>
      </>
    );
    mouth = null;
  }
  if (talking && mood !== 'triste') {
    const open = 4 + Math.abs(Math.sin(s * 13) * Math.sin(s * 5.3 + 1)) * 13;
    mouth = (
      <>
        <ellipse cx={240} cy={299} rx={13} ry={open} fill={C.eye} />
        <ellipse cx={240} cy={299 + open * 0.45} rx={8} ry={open * 0.4} fill={C.pink} />
      </>
    );
  }

  return (
    <svg viewBox="70 95 340 305" width={size} height={size * BOLHA_RATIO} overflow="visible" style={{ display: 'block' }}>
      <defs>
        <radialGradient id={`${id}b`} gradientUnits="userSpaceOnUse" cx="196" cy="158" r="270" fx="190" fy="150">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.38" stopColor="#FDFCFF" />
          <stop offset="0.78" stopColor="#E6DEFF" />
          <stop offset="1" stopColor="#C2B2FF" />
        </radialGradient>
        <radialGradient id={`${id}sp`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#201365" />
          <stop offset="0.55" stopColor={C.eye} />
          <stop offset="1" stopColor="#8576D3" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
          {RIM.map((c, i) => (
            <stop key={c} offset={i / (RIM.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        {/* Um degradê só para a silhueta toda, girando devagar: a borda furta-cor da bolha de sabão */}
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="80" y1="110" x2="400" y2="390" gradientTransform={`rotate(${s * 40} 240 250)`}>
          {RIM.map((c, i) => (
            <stop key={c} offset={i / (RIM.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}c`}>
          <stop offset="0" stopColor={C.pink} stopOpacity="0.75" />
          <stop offset="1" stopColor={C.pink} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}i`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="22" result="b" />
          <feOffset in="b" dx="-14" dy="-24" result="o1" />
          <feComposite in="SourceAlpha" in2="o1" operator="arithmetic" k2="1" k3="-1" result="r1" />
          <feFlood floodColor={C.primary} floodOpacity="0.62" />
          <feComposite in2="r1" operator="in" result="sh" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="b2" />
          <feOffset in="b2" dx="0" dy="-9" result="o3" />
          <feComposite in="SourceAlpha" in2="o3" operator="arithmetic" k2="1" k3="-1" result="r3" />
          <feFlood floodColor={C.pink} floodOpacity="0.55" />
          <feComposite in2="r3" operator="in" result="bounce" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="sh" />
            <feMergeNode in="bounce" />
          </feMerge>
        </filter>
        <filter id={`${id}d`} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="18" stdDeviation="14" floodColor={C.primary} floodOpacity="0.38" />
        </filter>
        <filter id={`${id}s`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        {hat ? <clipPath id={`${id}k`}>{circles(-8)}</clipPath> : null}
        {hat ? (
          <linearGradient id={`${id}h`} x1="0.2" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#E53935" />
            <stop offset="1" stopColor="#B71C1C" />
          </linearGradient>
        ) : null}
      </defs>
      <g filter={url('d')}>
        <g fill={url('f')}>{circles(0)}</g>
      </g>
      <g fill={url('b')} filter={url('i')}>
        {circles(-8)}
      </g>
      {/* O brilho do topo passa da borda: em fundo escuro, com o gorro, ele apareceria como uma mancha. */}
      <g clipPath={hat ? url('k') : undefined}>
        <ellipse cx={196} cy={172} rx={86} ry={54} transform="rotate(-30 196 172)" fill={url('sp')} opacity={0.7} />
        <ellipse cx={178} cy={150} rx={46} ry={17} transform="rotate(-34 178 150)" fill="#fff" opacity={0.85} filter={url('s')} />
        <ellipse cx={180} cy={148} rx={30} ry={9} transform="rotate(-34 180 148)" fill="#fff" />
        <circle cx={230} cy={132} r={8} fill="#fff" opacity={0.95} />
        <ellipse cx={338} cy={230} rx={14} ry={6} transform="rotate(40 338 230)" fill="#fff" opacity={0.5} />
      </g>
      <circle cx={172} cy={296} r={24} fill={url('c')} />
      <circle cx={308} cy={296} r={24} fill={url('c')} />
      <g transform={`translate(${look[0]} ${look[1]})`}>
        {face}
        {mouth}
      </g>
      {hat ? (
        <>
          <path d="M172 122C176 60 236 38 286 52C330 64 352 104 358 148C340 124 322 110 304 120Z" fill={url('h')} />
          <path d="M196 90Q222 60 260 58" stroke="#F87171" strokeWidth="6" fill="none" strokeLinecap="round" opacity={0.7} />
          <path d="M160 120Q240 96 320 120Q326 134 314 142Q240 120 166 142Q154 134 160 120Z" fill="#fff" stroke="#E5E7EB" strokeWidth="3" />
          <circle cx="358" cy="150" r="17" fill="#fff" stroke="#E5E7EB" strokeWidth="3" />
        </>
      ) : null}
    </svg>
  );
};
