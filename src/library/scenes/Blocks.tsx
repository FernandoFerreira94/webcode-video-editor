import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import type { StyleTokens } from '../core/tokens';
import { TopShade, sceneFields } from './base';

export const blocksSchema = z.object({
  ...sceneFields,
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const TILE = 300;
const GAP = 26;
const PER_COL = 7;
const COLS = 5;

const VIOLET = '#7C3AED';

/** Um componente de interface em miniatura. `beat` avança 1 a cada batida e alterna o estado dele. */
const Tile: React.FC<{ kind: number; beat: number; t: StyleTokens }> = ({ kind, beat, t }) => {
  const { primary, accent, text, bg, muted } = t.colors;
  const on = Math.floor(beat) % 2 === 0;
  const slide = interpolate(beat % 1, [0, 0.3], [on ? 0 : 1, on ? 1 : 0], { extrapolateRight: 'clamp' });
  switch (kind) {
    case 0:
      return (
        <div style={{ padding: '24px 46px', borderRadius: 22, background: primary, color: bg, fontWeight: 900, fontSize: 40, transform: `scale(${0.92 + slide * 0.1})` }}>Salvar</div>
      );
    case 1:
      return (
        <div style={{ width: 168, height: 92, borderRadius: 46, background: slide > 0.5 ? accent : muted, position: 'relative' }}>
          <div style={{ position: 'absolute', top: 10, left: 10 + slide * 76, width: 72, height: 72, borderRadius: 36, background: text }} />
        </div>
      );
    case 2:
      return (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 170 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ width: 38, height: 60 + (Math.sin(beat * 1.6 + i * 1.3) + 1) * 52, borderRadius: 10, background: i === 2 ? primary : muted }} />
          ))}
        </div>
      );
    case 3:
      return <div style={{ fontFamily: t.fonts.serif, fontStyle: 'italic', fontSize: 170, lineHeight: 1, color: text }}>Aa</div>;
    case 4:
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ width: 92, height: 92, borderRadius: 24, background: [primary, accent, text, VIOLET][(i + Math.floor(beat)) % 4] }} />
          ))}
        </div>
      );
    case 5: {
      const p = (Math.sin(beat * 1.2) + 1) / 2;
      return (
        <div style={{ width: 220, height: 18, borderRadius: 9, background: muted, position: 'relative' }}>
          <div style={{ width: `${p * 100}%`, height: '100%', borderRadius: 9, background: accent }} />
          <div style={{ position: 'absolute', left: `${p * 100}%`, top: -17, width: 52, height: 52, marginLeft: -26, borderRadius: 26, background: text }} />
        </div>
      );
    }
    default:
      return (
        <div style={{ width: 220, display: 'grid', gap: 16 }}>
          <div style={{ width: 76, height: 76, borderRadius: 38, background: primary }} />
          <div style={{ height: 20, borderRadius: 10, background: text, width: '90%' }} />
          <div style={{ height: 20, borderRadius: 10, background: muted, width: `${40 + slide * 30}%` }} />
        </div>
      );
  }
};

/** Parede de componentes de interface vivos (botão, chave, gráfico...). Para falar de design e sistemas. */
export const Blocks: React.FC<z.infer<typeof blocksSchema> & BaseMotionProps> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const loop = PER_COL * (TILE + GAP);
  return (
    <AbsoluteFill style={{ background: t.colors.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -260, top: -300, display: 'flex', gap: GAP, transform: 'rotate(-12deg)', fontFamily: t.fonts.body }}>
        {Array.from({ length: COLS }, (_, c) => {
          const run = (frame * 5 * speed + enter(frame, fps, c * 2, 'smooth') * 500) % loop;
          return (
            <div key={c} style={{ width: TILE, transform: `translateY(${c % 2 ? run - loop : -run}px)` }}>
              {Array.from({ length: PER_COL * 2 + 1 }, (_, n) => (
                <div
                  key={n}
                  style={{
                    height: TILE,
                    boxSizing: 'border-box',
                    marginBottom: GAP,
                    borderRadius: 44,
                    background: t.colors.surface,
                    border: '2px solid rgba(255,255,255,0.12)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Tile kind={(n + c * 3) % PER_COL} beat={(frame * speed) / 22 + (((n % PER_COL) * 0.37 + c * 0.6) % 2)} t={t} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <TopShade strength={0.95} />
    </AbsoluteFill>
  );
};
