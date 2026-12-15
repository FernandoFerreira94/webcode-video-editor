import React from 'react';
import { useTokens } from '../core/style-context';
import { fontFamily, fonts, type FontId } from './fonts';
import { isSpace, longestWord, type RichWord } from './rich';
import { resolvePaint, ring, withAlpha, type Css, type Paint, type TextStyle } from './styles';

export type LiveWord = RichWord & {
  /** Movimento da palavra inteira. */
  css?: Css;
  /** Movimento letra a letra (um por caractere). */
  letters?: Css[];
  /** Quanto do marca-texto já foi riscado, 0 a 1. */
  marker?: number;
};
export type LiveLine = { words: LiveWord[]; css?: Css };

type Props = {
  lines: LiveLine[];
  look: TextStyle;
  size: number;
  align?: 'left' | 'center' | 'right';
};

/** Aplica escolhas da pessoa (fonte, cores) por cima de um estilo pronto. */
export const customize = (
  base: TextStyle,
  o: { font?: FontId; color?: Paint; emphasisColor?: Paint; upper?: boolean },
): TextStyle => ({
  ...base,
  ...(o.font ? { font: o.font, weight: Math.max(...fonts[o.font].faces.map((f) => f.weight)) } : {}),
  ...(o.color ? { color: o.color, gradient: undefined } : {}),
  ...(o.upper === undefined ? {} : { upper: o.upper }),
  emphasis: {
    ...base.emphasis,
    ...(o.font ? { weight: undefined } : {}),
    ...(o.emphasisColor ? (base.emphasis.marker ? { marker: o.emphasisColor } : { color: o.emphasisColor }) : {}),
  },
});

/** Encolhe só quando a maior palavra não cabe na largura disponível (px). */
export const fitSize = (lines: RichWord[][], look: TextStyle, size: number, width: number) => {
  const chars = longestWord(lines) * fonts[look.font].charWidth * (look.upper ? 1.12 : 1);
  const pad = look.box ? look.box.padX * 2 : 0;
  return Math.min(size, width / (chars + pad));
};

const Letters: React.FC<{ word: LiveWord }> = ({ word }) =>
  word.letters ? (
    <>
      {[...word.text].map((c, i) => (
        <span key={i} style={{ display: 'inline-block', ...word.letters![i] }}>
          {c}
        </span>
      ))}
    </>
  ) : (
    <>{word.text}</>
  );

/**
 * Desenha texto em duas camadas: atrás, contorno e sombra; na frente, só o preenchimento.
 * Com uma camada só, o contorno de cada letra cobriria a letra vizinha quando elas se movem separadas.
 */
export const StyledText: React.FC<Props> = ({ lines, look, size, align = 'center' }) => {
  const tokens = useTokens();
  const c = (p: Paint) => resolvePaint(tokens, p);
  const em = look.emphasis;

  const wordCss = (w: LiveWord, back: boolean): Css => {
    const font = w.em && em.font ? em.font : look.font;
    const color = w.em && em.color ? em.color : look.color;
    const gradient = look.gradient && !w.em ? look.gradient : undefined;
    return {
      display: 'inline-block',
      position: 'relative',
      whiteSpace: 'pre',
      fontFamily: fontFamily(font),
      fontWeight: (w.em && em.weight) || look.weight,
      fontStyle: fonts[font].faces.some((f) => 'style' in f && f.style === 'italic') ? 'italic' : 'normal',
      fontSize: w.em && em.scale ? `${em.scale}em` : undefined,
      color: back ? (look.outline ? c(look.outline.color) : 'transparent') : c(color),
      ...(!back && gradient
        ? {
            // A folga impede que o recorte do degradê corte acentos e pernas de letra.
            padding: '0.2em 0.06em',
            margin: '-0.2em -0.06em',
            backgroundImage: `linear-gradient(180deg, ${c(gradient[0])} 28%, ${c(gradient[1])} 78%)`,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
          }
        : {}),
      ...w.css,
    };
  };

  const layer = (back: boolean): React.ReactNode =>
    lines.map((line, li) => {
      const words = line.words.map((w, i) =>
        isSpace(w) ? (
          <React.Fragment key={i}> </React.Fragment>
        ) : (
          <span key={i} style={wordCss(w, back)}>
            {back && w.em && em.marker ? (
              <span
                style={{
                  position: 'absolute',
                  inset: '0.04em -0.16em -0.02em',
                  borderRadius: '0.12em',
                  background: c(em.marker),
                  transform: `rotate(-1.2deg) scaleX(${w.marker ?? 1})`,
                  transformOrigin: '0 50%',
                }}
              />
            ) : null}
            <Letters word={w} />
          </span>
        ),
      );
      return (
        <div key={li} style={line.css}>
          {look.box ? (
            <span
              style={{
                background: back ? withAlpha(c(look.box.color), look.box.opacity ?? 1) : undefined,
                borderRadius: `${look.box.radius}em`,
                padding: `${look.box.padY}em ${look.box.padX}em`,
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone',
              }}
            >
              {words}
            </span>
          ) : (
            words
          )}
        </div>
      );
    });

  return (
    <div
      style={{
        position: 'relative',
        fontSize: size,
        lineHeight: look.box ? (look.lineHeight ?? 1.1) + look.box.padY * 2 + 0.06 : look.lineHeight ?? 1.06,
        letterSpacing: look.tracking ? `${look.tracking}em` : undefined,
        textTransform: look.upper ? 'uppercase' : 'none',
        textAlign: align,
        textWrap: 'balance',
      }}
    >
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          textShadow:
            [look.outline ? ring(look.outline.width, c(look.outline.color)) : '', look.shadow?.(c) ?? ''].filter(Boolean).join(', ') || undefined,
        }}
      >
        {layer(true)}
      </div>
      <div style={{ position: 'relative' }}>{layer(false)}</div>
    </div>
  );
};
