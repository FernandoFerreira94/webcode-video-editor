import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { alpha } from '../scenes/base';
import { fontFamily } from '../type/fonts';

export const liquidTextSchema = z.object({
  text: z.string().default('Fluido').describe('Uma ou duas palavras; cada palavra vai numa linha'),
  color: z.enum(['branco', 'primary', 'accent']).default('branco').describe('Cor do gel. Branco é o mais transparente'),
  size: z.number().min(80).max(420).default(250).describe('Altura da letra em px; encolhe sozinha se a palavra não couber'),
  fill: z.number().min(0).max(1).default(0).describe('Corpo do gel: 0 = transparente; suba quando o fundo é claro ou cheio e a palavra some'),
  y: z.number().min(0).max(1).default(0.42),
});
type Props = z.infer<typeof liquidTextSchema>;

/** Largura média de uma letra desta fonte, em fração da altura dela. */
const LETTER = 0.64;

/** Letras de gel transparente: a luz corre pela borda e cada uma cai e balança como gota. */
export const LiquidText: React.FC<Props & BaseMotionProps> = ({ text, color, size, fill, y, durationInFrames }) => {
  const id = `gel${useId().replace(/[^\w-]/g, '')}`;
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const { colors } = useTokens();
  const words = text.split(' ').filter(Boolean);
  const longest = Math.max(1, ...words.map((w) => w.length));
  const font = Math.min(size, (width * 0.9) / (longest * LETTER));
  const tint = color === 'branco' ? '#FFFFFF' : colors[color];
  const out = exit(frame, durationInFrames, 9);
  // A luz anda devagar em volta do texto: parada, o gel parece plástico.
  const angle = -2.2 + (frame / fps) * 0.7;
  const thick = font * 0.035;
  let index = 0;
  return (
    <AbsoluteFill>
      <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
        <filter id={id} x="-10%" y="-20%" width="120%" height="150%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={thick} result="dome" />
          <feSpecularLighting in="dome" surfaceScale={thick * 1.5} specularConstant={1.25} specularExponent={26} lightingColor="#fff" result="spec">
            <fePointLight x={width / 2 + Math.cos(angle) * width * 0.7} y={font + Math.sin(angle) * font * 2.4} z={font * 1.3} />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="shine" />
          {/* Borda por dentro: o vidro é mais denso onde a letra curva. */}
          <feComposite in="SourceAlpha" in2="dome" operator="arithmetic" k2={1.5} k3={-1.5} result="edge" />
          <feFlood floodColor={tint} floodOpacity={0.95} />
          <feComposite in2="edge" operator="in" result="wall" />
          <feFlood floodColor={tint} floodOpacity={Math.max(fill, color === 'branco' ? 0.2 : 0.5)} />
          <feComposite in2="SourceAlpha" operator="in" result="body" />
          <feGaussianBlur in="SourceAlpha" stdDeviation={thick * 1.6} />
          <feOffset dy={thick * 2} />
          <feComponentTransfer><feFuncA type="linear" slope={0.5} /></feComponentTransfer>
          <feComposite in2="SourceAlpha" operator="out" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="body" />
            <feMergeNode in="wall" />
            <feMergeNode in="shine" />
          </feMerge>
        </filter>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, transform: `translateY(-50%) scale(${1 - 0.06 * out})`, opacity: 1 - out, textAlign: 'center', fontFamily: fontFamily('fredoka'), fontWeight: 700, fontSize: font, lineHeight: 0.98, letterSpacing: '-0.02em', color: '#fff', filter: `url(#${id}) drop-shadow(0 0 ${font * 0.12}px ${alpha(tint === '#FFFFFF' ? colors.primary : tint, 0.35)})` }}>
        {words.map((word, i) => (
          <div key={i} style={{ whiteSpace: 'nowrap' }}>
            {[...word].map((char, j) => {
              const p = enter(frame, fps, index++ * 2, 'bouncy');
              // Mola que passa do lugar: enquanto passa, a letra achata e estica como gota.
              const squash = (1 - p) * 0.5;
              const idle = Math.sin(frame / 14 + index * 0.9) * 0.012 * font;
              return (
                <span key={j} style={{ display: 'inline-block', opacity: Math.min(1, p * 2), transformOrigin: '50% 100%', transform: `translateY(${(p - 1) * font * 0.9 + idle}px) scale(${1 - squash}, ${1 + squash})` }}>{char}</span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
