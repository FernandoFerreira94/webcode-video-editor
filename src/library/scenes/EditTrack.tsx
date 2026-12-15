import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { TopShade, alpha, sceneFields } from './base';

export const editTrackSchema = z.object({
  ...sceneFields,
  video: sceneFields.video.removeDefault().default('metade').describe('Onde fica o seu vídeo enquanto o cenário aparece'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const ROW_H = 98;
const ROW_GAP = 14;
const TOP = 500;
/** As faixas repetem a cada LOOP px, então nunca acabam. */
const LOOP = 2400;
const CLIPS = 6;
const wrap = (n: number) => ((n % LOOP) + LOOP) % LOOP;

/** Linha do tempo de edição correndo sob a agulha. Para falar de vídeo e edição. */
export const EditTrack: React.FC<z.infer<typeof editTrackSchema> & BaseMotionProps> = ({ speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  const x = frame * 9 * speed;
  const colors = [t.colors.primary, '#7C3AED', t.colors.accent, '#22C55E'];
  const rows = Math.ceil((height - TOP) / (ROW_H + ROW_GAP));
  const head = width / 2;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${t.colors.bg}, ${t.colors.surface})`, overflow: 'hidden' }}>
      {Array.from({ length: LOOP / 60 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', left: wrap(i * 60 - x) - 200, top: TOP - 46, width: 4, height: i % 4 ? 16 : 32, background: t.colors.muted }} />
      ))}
      {Array.from({ length: rows }, (_, r) => {
        const come = enter(frame, fps, r * 2, 'smooth');
        const color = colors[r % colors.length];
        return (
          <div key={r} style={{ position: 'absolute', top: TOP + r * (ROW_H + ROW_GAP), left: 0, transform: `translateX(${interpolate(come, [0, 1], [1100, 0])}px)` }}>
            {Array.from({ length: CLIPS }, (_, i) => {
              const w = 230 + random(`w${r}${i}`) * 156;
              const left = wrap(i * (LOOP / CLIPS) + r * 130 - x) - 600;
              const lit = left < head && left + w > head;
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    boxSizing: 'border-box',
                    left,
                    width: w,
                    height: ROW_H,
                    borderRadius: 22,
                    background: lit ? color : alpha(color, 0.5),
                    border: `4px solid ${lit ? t.colors.text : alpha(color, 0.9)}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '0 16px',
                    overflow: 'hidden',
                  }}
                >
                  {r % 3 === 1
                    ? Array.from({ length: 26 }, (_, k) => (
                        <div key={k} style={{ flex: '0 0 7px', height: 14 + random(`h${r}${i}${k}`) * 56, borderRadius: 4, background: alpha(t.colors.text, 0.85) }} />
                      ))
                    : [0, 1, 2, 3].map((k) => <div key={k} style={{ flex: '0 0 76px', height: 60, borderRadius: 12, background: `rgba(0,0,0,${0.2 + k * 0.07})` }} />)}
                </div>
              );
            })}
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: head - 4, top: TOP - 60, width: 8, height, background: t.colors.text, boxShadow: `0 0 34px ${t.colors.primary}` }} />
      <div style={{ position: 'absolute', left: head - 26, top: TOP - 76, width: 52, height: 40, borderRadius: 12, background: t.colors.text }} />
      <TopShade strength={0.35} />
    </AbsoluteFill>
  );
};
