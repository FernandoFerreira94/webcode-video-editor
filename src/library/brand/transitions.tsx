import React from 'react';
import { AbsoluteFill, interpolate, random, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease } from '../core/motion';
import type { TransitionDef } from '../transitions';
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
};
