import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { GlassIcon, glassIcons } from '../glass/icons';
import { toneOf } from '../glass/materials';
import { LiquidGlass } from './LiquidGlass';

export const liquidIslandSchema = z.object({
  title: z.string().default('Pagamento recebido'),
  sub: z.string().default('').describe('Linha menor, embaixo do título'),
  icon: z.enum(glassIcons).default('dinheiro'),
  result: z.string().default('').describe('Texto curto numa gota que se solta à direita, tipo "R$ 80" ou "3 novos". Vazio = sem gota'),
  y: z.number().min(0).max(1).default(0.13).describe('Altura do meio da ilha, de 0 (topo) a 1 (base)'),
});
type Props = z.infer<typeof liquidIslandSchema>;

const TALL = 176;
/** Segundo em que a gota do resultado se solta da ilha. */
const DETACH = 0.75;

export const liquidIslandCues = (props: Props) => (props.result ? [{ at: DETACH, sfx: 'gota' }] : []);

/** Ilha de vidro que nasce pequena no alto, abre com o aviso e solta uma gota com o resultado. */
export const LiquidIsland: React.FC<Props & BaseMotionProps> = ({ title, sub, icon, result, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width: screen, height: tall } = useVideoConfig();
  const tokens = useTokens();
  const tone = toneOf('liquido', tokens);
  const born = enter(frame, fps, 0, 'snappy');
  const back = exit(frame, durationInFrames, 12);
  const open = enter(frame, fps, 7, 'bouncy') * (1 - back);
  const free = result ? enter(frame, fps, DETACH * fps, 'bouncy') * (1 - back) : 0;
  const width = Math.min(960, screen * 0.89);
  // A gota do resultado cresce com o texto; a ilha cede o espaço dela.
  const bead = result ? Math.max(TALL, 90 + result.length * 34) : 0;
  const w = 210 + (width - 210) * open - (bead + 26) * free;
  const h = 72 + (TALL - 72) * open;
  const left = (width - (w + (bead + 26) * free)) / 2;
  const top = (TALL - h) / 2;
  const drops = [{ x: left, y: top, w, h, r: h / 2 }];
  if (free > 0.02) drops.push({ x: left + w - bead * (1 - free) + 26 * free, y: top, w: bead, h, r: h / 2 });
  const visible = born * (1 - interpolate(back, [0.7, 1], [0, 1], clamp01));
  const text = interpolate(open, [0.6, 0.95], [0, 1], clamp01) * visible;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: (screen - width) / 2, top: y * tall - TALL / 2, width, height: TALL, fontFamily: tokens.fonts.body, color: tone.ink, transform: `scale(${0.5 + 0.5 * born})` }}>
        <LiquidGlass width={width} height={TALL} drops={drops} opacity={visible} {...tone.liquid} goo={free > 0.02 && free < 0.9 ? 12 : 3} />
        <div style={{ position: 'absolute', left: left + 36, width: Math.max(0, w - 72), top: 0, height: TALL, display: 'flex', alignItems: 'center', gap: 26, opacity: text, overflow: 'hidden' }}>
          <GlassIcon name={icon} size={104} tone={tone} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 44, lineHeight: 1.1, ...tone.title }}>{title}</div>
            {sub ? <div style={{ fontSize: 32, lineHeight: 1.2, fontWeight: 500, color: tone.soft, marginTop: 6 }}>{sub}</div> : null}
          </div>
        </div>
        {result ? (
          <div style={{ position: 'absolute', left: left + w + 26, width: bead, top: 0, height: TALL, display: 'grid', placeItems: 'center', whiteSpace: 'nowrap', fontSize: 52, ...tone.title, opacity: interpolate(free, [0.7, 1], [0, 1], clamp01) * visible }}>{result}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
