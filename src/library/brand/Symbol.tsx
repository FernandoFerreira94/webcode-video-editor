import React, { useId } from 'react';
import { WEBCODE as W } from './colors';

/**
 * Símbolo da WebCode redesenhado em vetor sobre a logo oficial (Logo/Logo WebCode com Gradiente Neon.png):
 * seis nós, cada um com uma haste que entra na roda. Coordenadas com o centro em 0,0.
 */
const CX = 391;
const CY = 357;
const NODES = [
  { x: 386, y: 163, r: 49, from: W.blue, to: '#C45CF5', strand: 'M356 190C318 232 306 296 288 372' },
  { x: 561, y: 238, r: 45, from: '#D52BFF', to: '#FF5CF4', strand: 'M522 227C462 218 414 264 336 280' },
  { x: 583, y: 430, r: 45, from: '#D52BFF', to: '#FF5CF4', strand: 'M572 388C548 318 492 304 443 265' },
  { x: 410, y: 551, r: 48, from: W.blue, to: '#B04DF0', strand: 'M444 518C480 474 486 410 503 345' },
  { x: 230, y: 481, r: 45, from: '#007DFF', to: '#00B7FF', strand: 'M270 491C340 496 384 452 450 435' },
  { x: 199, y: 290, r: 45, from: '#0068FF', to: '#5C8CFF', strand: 'M213 332C236 388 298 414 350 446' },
];
/** As duas pontas que aparecem por trás, entre um nó e outro. */
const TAILS = ['M240 258Q266 234 298 229', 'M498 466Q520 462 538 448'];

/** Lado do quadro em unidades do desenho. */
const BOX = 520;

export const WebCodeSymbol: React.FC<{
  size: number;
  /** Hastes desenhadas, de 0 a 1. */
  draw?: number;
  /** Cada nó, de 0 (longe, invisível) a 1 (no lugar). Valor único ou um por nó. */
  nodes?: number | number[];
  rotate?: number;
  /** Quanto os nós viajam em espiral até o lugar. */
  scatter?: number;
  /** Pulso de luz correndo pelas hastes, 0 a 1 em laço; ausente = sem pulso. */
  pulse?: number;
  glow?: number;
  /** Luz e sombra nas hastes e nos nós; use quando o símbolo aparece grande. */
  volume?: boolean;
  style?: React.CSSProperties;
}> = ({ size, draw = 1, nodes = 1, rotate = 0, scatter = 0, pulse, glow = 0, volume = false, style }) => {
  const id = useId();
  const node = (i: number) => (typeof nodes === 'number' ? nodes : nodes[i]);
  return (
    <svg
      viewBox={`${-BOX / 2} ${-BOX / 2} ${BOX} ${BOX}`}
      width={size}
      height={size}
      style={{ display: 'block', overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${glow}px ${W.violet})` : undefined, ...style }}
    >
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1={200} y1={470} x2={590} y2={250}>
          <stop offset="0" stopColor="#1060FF" />
          <stop offset="0.35" stopColor="#3B3CF5" />
          <stop offset="0.65" stopColor={W.violet} />
          <stop offset="1" stopColor={W.magenta} />
        </linearGradient>
        <radialGradient id={`${id}h`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {NODES.map((n, i) => (
          <radialGradient key={i} id={`${id}n${i}`} cx="0.68" cy="0.26" r="0.85">
            <stop offset="0" stopColor={n.to} />
            <stop offset="1" stopColor={n.from} />
          </radialGradient>
        ))}
      </defs>
      <g transform={`rotate(${rotate}) translate(${-CX} ${-CY})`}>
        <g fill="none" stroke={`url(#${id}s)`} strokeWidth={29}>
          {draw > 0
            ? [...NODES.map((n) => n.strand), ...TAILS].map((d) => (
                <path key={d} d={d} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - draw} />
              ))
            : null}
        </g>
        {volume && draw >= 1 ? (
          // Brilho fino no alto da haste e sombra onde ela passa por baixo da vizinha.
          <>
            <g fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.34} transform="translate(-5 -6)">
              {NODES.map((n) => (
                <path key={n.strand} d={n.strand} pathLength={1} strokeDasharray="0.62 2" strokeDashoffset={-0.16} />
              ))}
            </g>
            <g fill="none" stroke="#0B0524" strokeWidth={29} opacity={0.2}>
              {[0, 1, 2].map((k) => NODES.map((n) => <path key={`${k}${n.strand}`} d={n.strand} pathLength={1} strokeDasharray={`${0.2 - k * 0.06} 2`} strokeDashoffset={-(0.8 + k * 0.06)} />))}
            </g>
          </>
        ) : null}
        {pulse === undefined
          ? null
          : NODES.map((n, i) => (
              <path
                key={i}
                d={n.strand}
                pathLength={1}
                fill="none"
                stroke="#fff"
                strokeWidth={9}
                strokeLinecap="round"
                strokeDasharray="0.12 3"
                strokeDashoffset={-((pulse + i / 6) % 1)}
                opacity={Math.sin(((pulse + i / 6) % 1) * Math.PI) * 0.9}
              />
            ))}
        {NODES.map((n, i) => {
          const p = node(i);
          if (p <= 0) return null;
          // Espiral: quanto mais longe de chegar, mais girado e mais distante do centro.
          const left = (1 - p) * scatter;
          const a = Math.atan2(n.y - CY, n.x - CX) - left * 2.6;
          const d = Math.hypot(n.x - CX, n.y - CY) * (1 + left * 2.2);
          const x = CX + Math.cos(a) * d;
          const y = CY + Math.sin(a) * d;
          const r = n.r * (scatter ? 0.35 + p * 0.65 : p);
          // A luz vem sempre de cima, mesmo com o símbolo girado.
          const light = ((-60 - rotate) * Math.PI) / 180;
          return (
            <g key={i} opacity={Math.min(1, p * 3)}>
              <circle cx={x} cy={y} r={r} fill={`url(#${id}n${i})`} />
              {volume ? (
                <>
                  <circle cx={x} cy={y} r={r - 2} fill="none" stroke="#fff" strokeWidth={3} opacity={0.22} />
                  <circle cx={x + Math.cos(light) * r * 0.45} cy={y + Math.sin(light) * r * 0.45} r={r * 0.42} fill={`url(#${id}h)`} />
                </>
              ) : null}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

/** O "C" da logo: arco grosso de pontas redondas, do magenta (em cima) ao azul (embaixo). */
export const NeonC: React.FC<{ height: number; draw: number }> = ({ height, draw }) => {
  const id = useId();
  return (
    <svg viewBox="0 0 204 210" height={height} width={(height * 204) / 210} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={130} y1={0} x2={100} y2={210}>
          <stop offset="0.04" stopColor={W.magenta} />
          <stop offset="0.48" stopColor={W.violet} />
          <stop offset="0.9" stopColor={W.cyan} />
        </linearGradient>
      </defs>
      {draw > 0 ? (
        <path d="M185 38C120 -8 20 14 20 105C20 196 120 218 185 172" pathLength={1} fill="none" stroke={`url(#${id})`} strokeWidth={39} strokeLinecap="round" strokeDasharray="1 2" strokeDashoffset={1 - draw} />
      ) : null}
    </svg>
  );
};
