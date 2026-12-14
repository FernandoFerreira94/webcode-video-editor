import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { Text, textSchema } from '../library/text/Text';
import { textIn, textLoop, textOut } from '../library/type/animate';
import type { z } from 'zod';

type Demo = z.input<typeof textSchema>;

/** Uma cena por entrada, cada uma no estilo em que ela rende mais, variando saída e movimento. */
export const typeMotionDemos: Demo[] = [
  { text: 'Texto que *surge*|palavra por palavra', style: 'limpo', enter: 'surgir', exit: 'sumir' },
  { text: 'Sobe de trás|da *máscara*', style: 'editorial', enter: 'subir', exit: 'desfocar' },
  { text: 'Cada palavra|*salta*', style: 'contorno', enter: 'saltar', exit: 'encolher', loop: 'pulsar' },
  { text: '*Carimbo*', style: 'impacto', enter: 'carimbo', exit: 'cair' },
  { text: 'Entra em *foco*', style: 'degrade', enter: 'desfoque', exit: 'desfocar', loop: 'aproximar' },
  { text: 'Letras que *viram*', style: 'cartaz', enter: 'virar', exit: 'encolher' },
  { text: 'Desliza|linha a *linha*', style: 'caixa', enter: 'deslizar', exit: 'sumir', loop: 'flutuar' },
  { text: 'npm run *render*', style: 'codigo', enter: 'digitar', exit: 'sumir' },
  { text: 'Marca *texto* riscando', style: 'marcador', enter: 'surgir', exit: 'cair', loop: 'balancar' },
];

export const TYPE_MOTION_SLOT = 66;

/** Vitrine das animações de texto: entrada, movimento e saída de cada cena, com o nome embaixo. */
export const TypeMotion: React.FC = () => {
  const t = resolveTokens();
  return (
    <StyleProvider tokens={t}>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 32%, #4a4350 0%, #131318 70%)' }}>
        {typeMotionDemos.map((d, i) => (
          <Sequence key={i} from={i * TYPE_MOTION_SLOT} durationInFrames={TYPE_MOTION_SLOT}>
            <Text {...d} position="center" durationInFrames={TYPE_MOTION_SLOT} />
            <div style={{ position: 'absolute', left: 70, right: 70, bottom: 110, fontFamily: t.fonts.body }}>
              <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 28, letterSpacing: 4, textTransform: 'uppercase' }}>Entrada</div>
              <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 60, letterSpacing: '-0.03em' }}>{textIn[d.enter ?? 'surgir'].label}</div>
              <div style={{ color: t.colors.muted, fontWeight: 500, fontSize: 30, marginTop: 6 }}>
                Saída: {textOut[d.exit ?? 'sumir'].label} · Movimento: {textLoop[d.loop ?? 'nenhum'].label}
              </div>
            </div>
          </Sequence>
        ))}
      </AbsoluteFill>
    </StyleProvider>
  );
};
