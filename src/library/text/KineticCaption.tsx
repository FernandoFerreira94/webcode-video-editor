import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Word } from '../../project/schema';
import { clamp01, enter } from '../core/motion';
import { useTokens } from '../core/style-context';

type Props = {
  words: Word[]; // tempo do vídeo final, em segundos
  maxWords?: number;
  position?: 'bottom' | 'center' | 'top';
  uppercase?: boolean;
  variant?: 'padrao' | 'karaoke';
};

type Group = { words: Word[]; start: number; end: number };

/** Agrupa palavras em blocos curtos; quebra em pausas e pontuação. */
const groupWords = (words: Word[], maxWords: number): Group[] => {
  const groups: Group[] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const pause = next ? next.start - w.end > 0.35 : true;
    const punct = /[.!?,;:]$/.test(w.text);
    if (cur.length >= maxWords || pause || punct) {
      groups.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
      cur = [];
    }
  });
  return groups;
};

/** Legenda dinâmica palavra a palavra, com a palavra falada em destaque. */
export const KineticCaption: React.FC<Props> = ({
  words,
  maxWords = 3,
  position = 'bottom',
  uppercase = false,
  variant = 'padrao',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const now = frame / fps;
  const groups = useMemo(() => groupWords(words, maxWords), [words, maxWords]);
  const idx = groups.findIndex((g, i) => {
    const nextStart = groups[i + 1]?.start ?? g.end + 0.6;
    return now >= g.start && now < Math.min(nextStart, g.end + 0.6);
  });
  if (idx === -1) return null;
  const g = groups[idx];
  const local = Math.round((now - g.start) * fps);
  const pIn = enter(local, fps, 0, 'snappy');
  const top = { bottom: '70%', center: '46%', top: '18%' }[position];

  if (variant === 'karaoke') {
    const letters = g.words.reduce((n, w) => n + w.text.length + 1, 0);
    return (
      <AbsoluteFill style={{ alignItems: 'center' }}>
        <div
          style={{
            position: 'absolute',
            top: position === 'center' ? '50%' : top,
            whiteSpace: 'nowrap',
            fontFamily: t.fonts.body,
            fontWeight: 900,
            fontSize: Math.min(88, 940 / (letters * (uppercase ? 0.7 : 0.58))),
            letterSpacing: '-0.03em',
            textTransform: uppercase ? 'uppercase' : 'none',
            textShadow: '0 4px 6px rgba(0,0,0,0.55), 0 10px 34px rgba(0,0,0,0.6)',
            transform: `translateY(${interpolate(pIn, [0, 1], [14, 0])}px)`,
          }}
        >
          {g.words.map((w, i) => {
            // A cor acende na palavra falada e esfria para branco depois que ela passa.
            const cool = interpolate(now - w.end, [0.05, 0.3], [0, 100], clamp01);
            const color = now < w.start ? t.colors.text : `color-mix(in srgb, ${t.colors.text} ${cool}%, ${t.colors.accent})`;
            return (
              <span key={i} style={{ display: 'inline-block', margin: '0 0.13em', color, opacity: now < w.start ? 0.5 : 1 }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top,
          width: '88%',
          textAlign: 'center',
          fontFamily: t.fonts.body,
          fontWeight: 900,
          fontSize: 78,
          lineHeight: 1.1,
          textTransform: uppercase ? 'uppercase' : 'none',
          transform: `scale(${interpolate(pIn, [0, 1], [0.9, 1])})`,
          opacity: pIn,
        }}
      >
        {g.words.map((w, i) => {
          const active = now >= w.start && now < w.end + 0.05;
          const spoken = now >= w.start;
          const pop = interpolate(now - w.start, [0, 0.12], [1.15, 1], clamp01);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                margin: '0 10px',
                color: active ? t.colors.accent : t.colors.text,
                opacity: spoken ? 1 : 0.55,
                transform: `scale(${active ? pop : 1})`,
                WebkitTextStroke: '2px rgba(0,0,0,0.55)',
                textShadow: '0 6px 18px rgba(0,0,0,0.5)',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
