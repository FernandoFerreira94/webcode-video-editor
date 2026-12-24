import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { GlassIcon, glassIcons } from '../glass/icons';
import { toneOf } from '../glass/materials';
import { LiquidGlass } from './LiquidGlass';
import { splitDrops } from './shape';

export const liquidSplitSchema = z.object({
  title: z.string().default('Um sistema').describe('Texto da gota única, até 3 palavras'),
  items: z
    .array(z.object({ label: z.string(), icon: z.enum(glassIcons).default('nenhum') }))
    .min(2)
    .max(5)
    .describe('Texto de cada gota separada, de 2 a 5, até 4 palavras'),
  mode: z.enum(['separar', 'juntar']).default('separar').describe('separar = uma gota vira várias; juntar = várias viram uma'),
  morphAt: z.number().min(0.2).default(0.9).describe('Segundos depois da entrada em que começa a transformar: ponha na palavra da virada'),
  y: z.number().min(0).max(1).default(0.5).describe('Altura do meio, de 0 (topo) a 1 (base)'),
});
type Props = z.infer<typeof liquidSplitSchema>;

const MORPH_SECONDS = 0.95;
const PILL = 156;

export const liquidSplitCues = (props: Props) => [{ at: props.morphAt, sfx: props.mode === 'juntar' ? 'gota' : 'bolha' }];

/** Uma gota de vidro que se divide em várias, cada uma com seu texto. Ou o caminho de volta. */
export const LiquidSplit: React.FC<Props & BaseMotionProps> = ({ title, items, mode, morphAt, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width: screen, height: tall } = useVideoConfig();
  const tokens = useTokens();
  const tone = toneOf('liquido', tokens);
  const show = enter(frame, fps, 0, 'bouncy');
  const out = exit(frame, durationInFrames, 9);
  const turn = interpolate(frame, [morphAt * fps, (morphAt + MORPH_SECONDS) * fps], [0, 1], { ...clamp01, easing: ease.inOut });
  const q = mode === 'juntar' ? 1 - turn : turn;
  const box = { width: Math.min(820, screen * 0.8), pill: PILL, gap: 40, seed: Math.min(620, screen * 0.6) };
  const drops = splitDrops(items.length, q, box);
  const height = items.length * PILL + (items.length - 1) * box.gap;
  const scale = (0.7 + 0.3 * show) * (1 - 0.08 * out);
  const visible = Math.min(1, show * 1.6) * (1 - out);
  const one = interpolate(q, [0, 0.36], [1, 0], clamp01);
  const many = interpolate(q, [0.42, 0.8], [0, 1], clamp01);
  const label: React.CSSProperties = { position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, whiteSpace: 'nowrap', color: tone.ink, fontSize: 56, ...tone.title };
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: (screen - box.width) / 2, top: y * tall - height / 2, width: box.width, height, fontFamily: tokens.fonts.body, transform: `scale(${scale})` }}>
        <LiquidGlass width={box.width} height={height} drops={drops} opacity={visible} {...tone.liquid} goo={interpolate(q, [0, 0.08, 0.9, 1], [3, 18, 18, 3], clamp01)} />
        <div style={{ ...label, inset: 0, fontSize: 64, opacity: one * visible, transform: `scale(${0.9 + 0.1 * one})` }}>{title}</div>
        {items.map((item, i) => (
          <div key={i} style={{ ...label, left: 0, width: box.width, top: drops[i].y, height: PILL, opacity: many * visible, transform: `scale(${0.88 + 0.12 * many})` }}>
            <GlassIcon name={item.icon} size={88} tone={tone} />
            {item.label}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
