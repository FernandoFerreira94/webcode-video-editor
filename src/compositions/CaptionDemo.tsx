import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { KineticCaption } from '../library/text/KineticCaption';
import type { CaptionHighlight } from '../library/type/caption-options';
import { textStyles, type TextStyleId } from '../library/type/styles';

const PHRASE = 'Você grava, a IA edita tudo. Legenda pronta em segundos!';
/** Fala sintética: ~0,3 s por palavra, com pausa depois da pontuação. */
const WORDS = (() => {
  let t = 0.15;
  return PHRASE.split(' ').map((text) => {
    const start = t;
    t += 0.3;
    const end = t - 0.04;
    if (/[.,!]$/.test(text)) t += 0.25;
    return { text, start, end };
  });
})();

export const captionDemos: { style: TextStyleId; highlight: CaptionHighlight; maxWords: number }[] = [
  { style: 'contorno', highlight: 'cor', maxWords: 3 },
  { style: 'contorno', highlight: 'caixa', maxWords: 3 },
  { style: 'limpo', highlight: 'karaoke', maxWords: 4 },
  { style: 'impacto', highlight: 'cor', maxWords: 2 },
  { style: 'caixa', highlight: 'surgir', maxWords: 3 },
  { style: 'marcador', highlight: 'caixa', maxWords: 3 },
  { style: 'cartaz', highlight: 'cor', maxWords: 2 },
  { style: 'neon', highlight: 'karaoke', maxWords: 3 },
  { style: 'limpo', highlight: 'foco', maxWords: 3 },
];
export const CAPTION_SLOT = 120;
const LABEL: Record<CaptionHighlight, string> = { cor: 'cor', caixa: 'etiqueta', karaoke: 'karaokê', surgir: 'surgir ao falar', foco: 'nascer do desfoque', nenhum: 'sem destaque' };

/** Vitrine das legendas: a mesma fala em cada combinação de estilo e destaque. */
export const CaptionDemo: React.FC = () => {
  const t = resolveTokens();
  return (
    <StyleProvider tokens={t}>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 32%, #6a5a55 0%, #17151a 70%)' }}>
        {captionDemos.map((d, i) => (
          <Sequence key={i} from={i * CAPTION_SLOT} durationInFrames={CAPTION_SLOT}>
            <KineticCaption words={WORDS} position="center" {...d} />
            <div style={{ position: 'absolute', left: 70, right: 70, bottom: 110, fontFamily: t.fonts.body }}>
              <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 28, letterSpacing: 4, textTransform: 'uppercase' }}>Legenda</div>
              <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 60, letterSpacing: '-0.03em' }}>{textStyles[d.style].label}</div>
              <div style={{ color: t.colors.muted, fontWeight: 500, fontSize: 30, marginTop: 6 }}>Destaque: {LABEL[d.highlight]}</div>
            </div>
          </Sequence>
        ))}
      </AbsoluteFill>
    </StyleProvider>
  );
};
