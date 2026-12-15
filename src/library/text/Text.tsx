import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01 } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { blockCss, textIn, textInIds, textLoopIds, textOutIds, unitIn, type SplitBy } from '../type/animate';
import { fontIds } from '../type/fonts';
import { isSpace, parseRich } from '../type/rich';
import { customize, fitSize, StyledText, type LiveLine } from '../type/StyledText';
import { textStyleIds, textStyles, type Paint } from '../type/styles';

/** Vazio = a cor do estilo. Aceita cor do guia (primary, accent...) ou hex. */
const paint = z
  .string()
  .regex(/^(|bg|surface|primary|accent|text|muted|#[0-9a-fA-F]{6})$/, 'Use primary, accent, text, muted ou #RRGGBB')
  .default('');

export const textSchema = z.object({
  text: z.string().describe('O texto. *Asteriscos* destacam palavras; quebra de linha ou "|" separa linhas'),
  style: z.enum(textStyleIds).default('limpo').describe('Visual pronto (letra, contorno, sombra, fundo)'),
  font: z.enum(['estilo', ...fontIds]).default('estilo').describe('"estilo" usa a fonte do visual escolhido'),
  size: z.number().min(0).max(600).default(0).describe('Tamanho da letra em px (vídeo de 1080 de largura). 0 = tamanho do estilo'),
  color: paint.describe('Cor do texto: primary, accent, text ou #RRGGBB. Vazio = do estilo'),
  emphasisColor: paint.describe('Cor do destaque (*assim*). Vazio = do estilo'),
  align: z.enum(['left', 'center', 'right']).default('center'),
  position: z.enum(['top', 'center', 'bottom']).default('top'),
  rotate: z.number().min(-45).max(45).default(0).describe('Inclinação em graus'),
  enter: z.enum(textInIds).default('surgir').describe('Animação de entrada'),
  by: z.enum(['auto', 'letra', 'palavra', 'linha', 'tudo']).default('auto').describe('O que entra por vez. "auto" = o que combina com a entrada'),
  exit: z.enum(textOutIds).default('sumir').describe('Animação de saída'),
  loop: z.enum(textLoopIds).default('nenhum').describe('Movimento enquanto está na tela'),
  speed: z.number().min(0.25).max(4).default(1).describe('Velocidade da entrada (2 = o dobro)'),
});

const ANCHOR = {
  top: { top: '12%' },
  center: { top: '50%', transform: 'translateY(-50%)' },
  // Os Reels cobrem o rodapé com nome e botões: a base para antes disso.
  bottom: { bottom: '22%' },
} as const;

/** Texto nativo do editor: qualquer frase, em qualquer estilo, com entrada, saída e movimento. */
export const Text: React.FC<z.input<typeof textSchema> & BaseMotionProps> = ({ durationInFrames, ...raw }) => {
  const p = textSchema.parse(raw);
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const parsed = useMemo(() => parseRich(p.text), [p.text]);
  if (parsed.length === 0) return null;

  const look = customize(textStyles[p.style], {
    font: p.font === 'estilo' ? undefined : p.font,
    color: (p.color || undefined) as Paint | undefined,
    emphasisColor: (p.emphasisColor || undefined) as Paint | undefined,
  });
  const unit = width / 1080;
  const size = fitSize(parsed, look, (p.size || look.size) * unit, width * 0.88);

  const def = textIn[p.enter];
  // Com fundo, quem se move é a etiqueta inteira; letras soltas dentro de uma caixa parada parecem defeito.
  const wanted: SplitBy = p.by === 'auto' ? def.by : p.by;
  const by: SplitBy = look.box && p.enter !== 'digitar' && wanted !== 'tudo' ? 'linha' : wanted;
  const count = {
    letra: parsed.flat().reduce((n, w) => n + (isSpace(w) ? 0 : [...w.text].length), 0),
    palavra: parsed.flat().filter((w) => !isSpace(w)).length,
    linha: parsed.length,
    tudo: 1,
  }[by];
  const maxFrames = durationInFrames * 0.5;
  const at = (i: number) => unitIn(p.enter, by, i, count, frame, fps, p.speed, maxFrames);

  let n = 0;
  const lines: LiveLine[] = parsed.map((words, li) => ({
    css: by === 'linha' ? at(li) : by === 'tudo' ? at(0) : undefined,
    words: words.map((w) => {
      if (isSpace(w)) return w;
      const marker = interpolate(frame / (fps / 30) - n * (by === 'letra' ? 1 : 2), [8, 17], [0, 1], clamp01);
      if (by === 'letra') return { ...w, marker, letters: [...w.text].map(() => at(n++)) };
      const css = by === 'palavra' ? at(n) : undefined;
      n++;
      return { ...w, marker, css };
    }),
  }));

  const block = blockCss(p.exit, p.loop, frame, fps, durationInFrames);
  const origin = `${p.align} center`;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: '6%', right: '6%', fontSize: size, ...ANCHOR[p.position] }}>
        <div style={block.out}>
          <div style={{ transformOrigin: origin, ...block.loop }}>
            <div style={{ transform: p.rotate ? `rotate(${p.rotate}deg)` : undefined }}>
              <StyledText lines={lines} look={look} size={size} align={p.align} />
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
