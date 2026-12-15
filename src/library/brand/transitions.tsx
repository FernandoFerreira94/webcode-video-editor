import React, { useId } from 'react';
import { AbsoluteFill, interpolate, random, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease } from '../core/motion';
import type { TransitionDef } from '../transitions';
import { Bolha } from './Bolha';
import { BUBBLY as C, WEBCODE as W } from './colors';
import { WebCodeSymbol } from './Symbol';

const COLS = 5;
const ROWS = 8;

/** Bolhas sobem e tapam a tela; depois do corte, cada uma abre por dentro e estoura. */
const BubbleCover: React.FC<{ p: number }> = ({ p }) => {
  const { width, height } = useVideoConfig();
  const cw = width / COLS;
  const ch = height / ROWS;
  const full = Math.hypot(cw, ch) * 0.82;
  const colors = [C.primary, C.violet, C.lilac, C.pink, C.violet, C.primary];
  return (
    <AbsoluteFill>
      <svg width={width} height={height}>
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const col = i % COLS;
          const row = Math.floor(i / COLS);
          // As de baixo chegam primeiro; um pouco de acaso quebra a fileira.
          const late = ((ROWS - 1 - row) / ROWS) * 0.2 + random(`bolha-${i}`) * 0.07;
          const r = full * interpolate(p, [late, late + 0.2], [0, 1], { ...clamp01, easing: ease.out });
          const hole = full * interpolate(p, [0.53 + late, 0.72 + late], [0, 1], { ...clamp01, easing: ease.inOut });
          const band = r - hole;
          if (band <= 0.5) return null;
          const cx = (col + 0.5) * cw;
          const cy = (row + 0.5) * ch + (1 - r / full) * ch;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r={(r + hole) / 2} fill="none" stroke={colors[(col + row * 2) % colors.length]} strokeWidth={band + 1} />
              {hole === 0 ? <ellipse cx={cx - r * 0.42} cy={cy - r * 0.46} rx={r * 0.2} ry={r * 0.08} transform={`rotate(-42 ${cx - r * 0.42} ${cy - r * 0.46})`} fill="#fff" opacity={0.75} /> : null}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** O escuro fecha em volta do símbolo girando; no corte ele avança e a próxima cena abre de dentro. */
const SymbolGate: React.FC<{ p: number }> = ({ p }) => {
  const { width, height } = useVideoConfig();
  const far = Math.hypot(width, height) / 2 + 20;
  const close = interpolate(p, [0, 0.4], [0, far], { ...clamp01, easing: ease.inOut });
  const open = interpolate(p, [0.55, 1], [0, far], { ...clamp01, easing: ease.inOut });
  const zoom = interpolate(p, [0.05, 0.42, 0.55, 1], [0, 1, 1.15, 5], clamp01);
  const ring = (r: number, color: string) => <circle cx={width / 2} cy={height / 2} r={r} fill="none" stroke={color} strokeWidth={16} opacity={r > 0 ? 1 : 0} />;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {close > open ? <circle cx={width / 2} cy={height / 2} r={(close + open) / 2} fill="none" stroke={W.bg} strokeWidth={close - open} /> : null}
        {close < far ? ring(close, W.cyan) : null}
        {open > 0 && open < far ? ring(open, W.magenta) : null}
      </svg>
      <div style={{ position: 'absolute', left: width / 2, top: height / 2, transform: `translate(-50%,-50%) scale(${zoom})`, opacity: interpolate(p, [0.7, 0.92], [1, 0], clamp01) }}>
        <WebCodeSymbol size={560} rotate={-160 + p * 320} glow={30} />
      </div>
    </AbsoluteFill>
  );
};

/** Ondas sobem em camadas com a Bolha surfando na crista, tapam a tela e seguem para cima. */
const FoamWave: React.FC<{ p: number }> = ({ p }) => {
  const { width, height } = useVideoConfig();
  const amp = 70;
  const crest = (x: number, shift: number) => Math.sin(x / 150 + shift + p * 9) * amp;
  const edge = (y: number, shift: number) => Array.from({ length: 28 }, (_, i) => (i / 27) * width).map((x) => `${x} ${y + crest(x, shift)}`);
  const layers = [C.pink, C.lilac, C.violet, C.primary];
  const rise = (from: number) => interpolate(p, [from, from + 0.36], [height + amp, -amp * 1.5], { ...clamp01, easing: ease.inOut });
  const x = width * (0.12 + p * 0.75);
  return (
    <AbsoluteFill>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        {layers.map((c, i) => {
          // A última a chegar é a primeira a sair: as cores claras fecham o rastro.
          const top = rise(i * 0.035);
          const bottom = rise(0.53 + (layers.length - 1 - i) * 0.035);
          if (bottom <= top) return null;
          return <path key={c} d={`M${edge(top, i * 1.3).join('L')}L${edge(bottom, i * 1.3 + 2).reverse().join('L')}Z`} fill={c} />;
        })}
      </svg>
      <div style={{ position: 'absolute', left: x - 150, top: rise(0) - 210 + crest(x, 0), transform: `rotate(${Math.cos(x / 150 + p * 9) * 18}deg)` }}>
        <Bolha size={300} mood="feliz" wobble={2} />
      </div>
    </AbsoluteFill>
  );
};

const SLATS = 7;
/** Lâminas diagonais de vidro escuro com fio de neon entram alternadas, fecham a tela e saem pelo outro lado. */
const NeonSlats: React.FC<{ p: number }> = ({ p }) => {
  const id = useId();
  const { width, height } = useVideoConfig();
  const skew = width * 0.42;
  const w = (width + skew) / SLATS;
  const colors = [W.cyan, W.blue, W.violet, W.magenta];
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <svg width={width} height={height}>
        <defs>
          {colors.map((c) => (
            <linearGradient key={c} id={`${id}${c.slice(1)}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={height}>
              <stop offset="0" stopColor={c} stopOpacity="0.12" />
              <stop offset="0.5" stopColor={c} stopOpacity="0.62" />
              <stop offset="1" stopColor={c} stopOpacity="0.12" />
            </linearGradient>
          ))}
        </defs>
        {Array.from({ length: SLATS }, (_, i) => {
          const late = i * 0.026;
          const inn = interpolate(p, [late, late + 0.28], [1, 0], { ...clamp01, easing: ease.out });
          const out = interpolate(p, [0.54 + late, 0.82 + late], [0, 1], { ...clamp01, easing: ease.inOut });
          const shift = (i % 2 ? 1 : -1) * (inn - out) * (height + 40);
          const x = i * w - skew;
          const color = colors[Math.floor((i / SLATS) * colors.length)];
          return (
            // A lâmina corre pela própria diagonal: o x acompanha o y na inclinação do corte.
            <g key={i} transform={`translate(${(-shift / height) * skew} ${shift})`}>
              {[W.bg, `url(#${id}${color.slice(1)})`].map((fill) => (
                <path key={fill} d={`M${x + skew} 0h${w + 1}l${-skew} ${height}h${-w - 1}Z`} fill={fill} />
              ))}
              <line x1={x + skew + w} y1={0} x2={x + w} y2={height} stroke={color} strokeWidth={26} opacity={0.3} />
              <line x1={x + skew + w} y1={0} x2={x + w} y2={height} stroke={color} strokeWidth={7} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const brandTransitions: Record<string, TransitionDef> = {
  bubblyPop: {
    sfx: 'bolha',
    description: 'Bubbly: bolhas sobem, tapam a tela e estouram revelando a próxima cena. Use em vídeo da Bubbly, na troca de assunto; peça cerca de 0,8 s.',
    schema: z.object({}),
    Overlay: BubbleCover,
  },
  webcodeGate: {
    sfx: 'whoosh-giro',
    description: 'WebCode: a tela fecha em volta do símbolo girando e a próxima cena abre de dentro dele. Use em vídeo da WebCode, uma vez, na virada; peça cerca de 0,8 s.',
    schema: z.object({}),
    Overlay: SymbolGate,
  },
  bubblyWave: {
    sfx: 'gota',
    description: 'Bubbly: ondas lilás e rosa sobem com a Bolha surfando e levam a tela embora. Use em vídeo da Bubbly, numa virada leve; peça cerca de 0,9 s.',
    schema: z.object({}),
    Overlay: FoamWave,
  },
  webcodeSlats: {
    sfx: 'swish-duplo',
    description: 'WebCode: lâminas diagonais com fio de neon fecham e abrem a tela. Use em vídeo da WebCode, em corte rápido de assunto; peça cerca de 0,7 s.',
    schema: z.object({}),
    Overlay: NeonSlats,
  },
};
