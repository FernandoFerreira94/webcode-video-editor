import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { GlassPanel } from '../glass/card';
import { toneOf } from '../glass/materials';
import { parseEmphasis } from '../glass/shape';

export const liquidPhraseSchema = z.object({
  text: z.string().default('Um recado|*pra você*').describe('Até 3 linhas curtas; | quebra a linha e *asteriscos* destacam'),
  size: z.number().min(40).max(160).default(92).describe('Altura da letra em px'),
  y: z.number().min(0).max(1).default(0.25).describe('Altura do meio da placa, de 0 (topo) a 1 (base)'),
});
type Props = z.infer<typeof liquidPhraseSchema>;

/** Largura média de uma letra em negrito, em fração da altura dela. */
const LETTER = 0.57;
const PADDING = 52;

/** Frase grande dentro de uma placa de vidro que nasce como gota, com as palavras entrando uma a uma. */
export const LiquidPhrase: React.FC<Props & BaseMotionProps> = ({ text, size, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width: screen } = useVideoConfig();
  const tokens = useTokens();
  const tone = toneOf('liquido', tokens);
  const lines = text.split('|').map((line) => line.trim());
  const longest = Math.max(1, ...lines.map((line) => line.replace(/\*/g, '').length));
  const width = Math.min(screen * 0.9, longest * size * LETTER + PADDING * 2.6);
  const font = Math.min(size, (width - PADDING * 2) / (longest * LETTER));
  const born = enter(frame, fps, 0, 'bouncy');
  const out = exit(frame, durationInFrames, 8);
  const opacity = Math.min(1, born * 1.8) * (1 - out);
  let index = 0;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: (screen - width) / 2, top: `${y * 100}%`, transform: 'translateY(-50%)' }}>
        <GlassPanel tone={tone} width={width} sheen={0} style={{ opacity, transform: `translateY(${(born - 1) * 70 - out * 30}px) scale(${0.72 + 0.28 * born})`, textAlign: 'center', fontFamily: tokens.fonts.body, fontWeight: 700, fontSize: font, lineHeight: 1.14, letterSpacing: '-0.03em' }}>
          {lines.map((line, i) => (
            <div key={i} style={{ whiteSpace: 'nowrap' }}>
              {parseEmphasis(line).map(({ word, strong }, j) => {
                const p = enter(frame, fps, 2 + index++ * 1.5, 'snappy');
                return (
                  <span key={j} style={{ display: 'inline-block', marginLeft: j ? '0.24em' : 0, opacity: p, transform: `translateY(${(1 - p) * 0.45}em)`, ...(strong ? tone.emphasis : null) }}>{word}</span>
                );
              })}
            </div>
          ))}
        </GlassPanel>
      </div>
    </AbsoluteFill>
  );
};
