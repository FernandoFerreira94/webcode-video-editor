import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Word } from '../../project/schema';
import { clamp01, ease, enter } from '../core/motion';
import { customize, fitSize, StyledText, type LiveWord } from '../type/StyledText';
import type { CaptionHighlight } from '../type/caption-options';
import { textStyles, type TextStyle, type TextStyleId } from '../type/styles';

type Props = {
  words: Word[]; // tempo do vídeo final, em segundos
  maxWords?: number;
  position?: 'bottom' | 'center' | 'top';
  uppercase?: boolean;
  /** Visual da letra: os mesmos estilos do texto solto. */
  style?: TextStyleId;
  highlight?: CaptionHighlight;
  /** Tamanho da letra em px (1080 de largura). 0 = automático. */
  size?: number;
};

/** Legenda fica entre o tamanho de leitura e o de título: estilos gigantes (Impacto) são contidos. */
const captionSize = (look: TextStyle) => Math.min(Math.max(look.size, 64), 132);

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
  style = 'contorno',
  highlight = 'cor',
  size = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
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
  // Fala contínua: o bloco troca quase cheio, sem piscar do zero. Depois de uma pausa, ele entra de verdade.
  const flowing = idx > 0 && g.start - groups[idx - 1].end < 0.25;
  const pShow = interpolate(now - g.start, [0, 0.1], [flowing ? 0.7 : 0, 1], clamp01);
  // Só some devagar quando vem silêncio; se outro bloco entra logo, ele assume o lugar.
  const vanishAt = g.end + 0.6;
  const silent = (groups[idx + 1]?.start ?? Infinity) >= vanishAt;
  const pHide = silent ? interpolate(now, [vanishAt - 0.18, vanishAt], [0, 1], clamp01) : 0;
  const top = { bottom: '70%', center: '46%', top: '18%' }[position];

  const base: TextStyle = textStyles[style];
  const wanted = base.emphasis.marker ?? base.emphasis.color ?? 'accent';
  // Estilo cujo destaque tem a cor do próprio texto (Neon, Editorial) não destacaria nada na legenda.
  const hot = wanted === base.color || wanted === 'text' ? 'accent' : wanted;
  const look: TextStyle = {
    ...customize(base, { upper: uppercase || base.upper }),
    // Na legenda o destaque troca de palavra o tempo todo: só cor ou etiqueta, nada que mude a
    // largura da palavra (fonte, peso, escala), senão a linha inteira pula a cada sílaba.
    emphasis: highlight === 'caixa' ? { color: '#15120A', marker: hot } : { color: hot },
  };
  const unit = width / 1080;
  const rich = [g.words.flatMap((w, i) => (i ? [{ text: ' ', em: false }, { text: w.text, em: false }] : [{ text: w.text, em: false }]))];
  const fontSize = fitSize(rich, look, (size || captionSize(look)) * unit, width * 0.88);

  const live: LiveWord[] = g.words.flatMap((w, i) => {
    const active = now >= w.start && now < w.end + 0.05;
    const spoken = now >= w.start;
    const since = now - w.start;
    const pop = interpolate(since, [0, 0.06, 0.2], [1, 1.1, 1], { ...clamp01, easing: ease.out });
    const lit = highlight === 'karaoke' ? spoken : highlight === 'nenhum' || highlight === 'foco' ? false : active;
    const word: LiveWord = {
      text: w.text,
      em: lit,
      marker: interpolate(since, [0, 0.1], [0.3, 1], clamp01),
      css: {
        opacity:
          highlight === 'surgir' || highlight === 'foco'
            ? interpolate(since, [0, 0.08], [0, 1], clamp01)
            : highlight === 'nenhum'
              ? 1
              : interpolate(since, [-0.05, 0.05], [0.5, 1], clamp01),
        filter: highlight === 'foco' && since < 0.2 ? `blur(${interpolate(since, [0, 0.2], [0.2, 0], clamp01) * fontSize}px)` : undefined,
        transform: active && highlight !== 'nenhum' && highlight !== 'foco' && pop !== 1 ? `scale(${pop})` : undefined,
      },
    };
    return i ? [{ text: ' ', em: false }, word] : [word];
  });

  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top,
          width: '88%',
          transform: `translateY(${interpolate(pIn, [0, 1], [flowing ? 6 : 22, 0])}px) scale(${interpolate(pIn, [0, 1], [flowing ? 0.97 : 0.92, 1])})`,
          opacity: pShow * (1 - pHide),
        }}
      >
        <StyledText lines={[{ words: live }]} look={look} size={fontSize} />
      </div>
    </AbsoluteFill>
  );
};
