import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { draw, fitText } from '../ad/base';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { alpha } from '../scenes/base';
import { fontFamily } from '../type/fonts';
import { NEON, WEBCODE as W } from './colors';
import { NeonFrame, WindowDots } from './neon';

/**
 * Itens de série explicativa: a pilha que acende um bloco por episódio, o arquivo com linhas em destaque
 * e a entrada do Claude Code. Todos cabem na metade de cima, sobre um cenário com o vídeo em `metade`.
 */

const DISPLAY = fontFamily('montserrat');
const TECH = fontFamily('grotesk');
const BODY = fontFamily('inter');
const MONO = fontFamily('mono');

/** Meio da área livre acima do vídeo em `metade`, descontada a faixa de cima do Instagram. */
const ABOVE = 0.248;

/* ------------------------------------------------------------------ pilha */

export const webcodeStackSchema = z.object({
  items: z.array(z.object({ title: z.string(), sub: z.string().default('') })).min(2).max(6).describe('Blocos, de cima para baixo. O texto de apoio só aparece no bloco aceso'),
  lit: z.number().int().min(0).default(0).describe('Quantos blocos já entram acesos'),
  next: z.boolean().default(true).describe('Acender mais um bloco durante a cena'),
  at: z.number().min(0).default(0.5).describe('Segundo em que o bloco acende'),
});

/** Blocos vazios, só com o contorno; o da vez se enche de luz e ganha o texto de apoio. */
export const WebcodeStack: React.FC<z.infer<typeof webcodeStackSchema> & BaseMotionProps> = ({ items, lit, next, at, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 7);
  const gap = 14;
  const h = Math.min(112, (510 - gap * (items.length - 1)) / items.length);
  const total = items.length * h + gap * (items.length - 1);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 110, right: 110, top: height * ABOVE - total / 2, transform: `translateY(${out * -30}px)` }}>
        {items.map((item, i) => {
          const p = enter(frame, fps, i * 2.5, 'snappy');
          const isNext = next && i === lit;
          const on = i < lit ? 1 : isNext ? interpolate(frame, [at * fps, at * fps + 12], [0, 1], { ...clamp01, easing: ease.out }) : 0;
          const hit = isNext ? interpolate(frame, [at * fps, at * fps + 5, at * fps + 16], [0, 1, 0], clamp01) : 0;
          const sub = item.sub && on > 0.5;
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                height: h,
                marginBottom: gap,
                borderRadius: 26,
                overflow: 'hidden',
                opacity: Math.min(1, p * 1.3),
                transform: `translateX(${(1 - p) * (i % 2 ? 140 : -140)}px) scale(${1 + hit * 0.05})`,
                background: alpha(W.bg, 0.78),
                border: `3px ${on ? 'solid' : 'dashed'} ${on ? alpha('#FFFFFF', 0.5) : alpha('#B9C6FF', 0.45)}`,
                boxSizing: 'border-box',
                boxShadow: on ? `0 0 ${34 + hit * 60}px ${alpha(W.violet, 0.8 * on)}` : undefined,
              }}
            >
              <div style={{ position: 'absolute', inset: -3, background: NEON, clipPath: `inset(0 ${(1 - on) * 100}% 0 0)` }} />
              <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center', gap: 24, padding: '0 30px', color: '#fff' }}>
                <span style={{ fontFamily: TECH, fontWeight: 700, fontSize: h * 0.42, opacity: on ? 1 : 0.7 }}>{i + 1}</span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 900, letterSpacing: '-0.03em', fontSize: h * 0.46, opacity: 0.8 + 0.2 * on }}>{item.title}</span>
                {sub ? <span style={{ marginLeft: 'auto', fontFamily: BODY, fontWeight: 700, fontSize: fitText(item.sub, 400, 44, 0.54), opacity: (on - 0.5) * 2, whiteSpace: 'nowrap' }}>{item.sub}</span> : null}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- arquivo */

export const webcodeFileSchema = z.object({
  title: z.string().default('CLAUDE.md').describe('Nome na barra da janela'),
  kind: z.enum(['arquivo', 'pasta', 'tarefas']).default('arquivo').describe('arquivo = linhas de texto; pasta = lista de arquivos; tarefas = linhas que ganham um certo'),
  items: z
    .array(z.object({ title: z.string(), sub: z.string().default(''), at: z.number().default(-1).describe('Segundo em que a linha se destaca; -1 = nunca') }))
    .min(1)
    .max(5)
    .describe('Linhas, de cima para baixo. Linha que começa com # vira título'),
});

const ROW = 82;

/** Janela com as linhas se destacando na hora em que são faladas. Nunca mostre segredo, cliente ou endereço de banco. */
export const WebcodeFile: React.FC<z.infer<typeof webcodeFileSchema> & BaseMotionProps> = ({ title, kind, items, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const h = 84 + items.length * ROW + 26;
  return (
    <NeonFrame width={940} height={h} durationInFrames={durationInFrames} lift={height / 2 - height * ABOVE} from={-500}>
      <div style={{ height: 80, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', background: 'rgba(255,255,255,0.06)', borderBottom: '2px solid rgba(255,255,255,0.09)' }}>
        <WindowDots />
        <span style={{ marginLeft: 14, fontFamily: MONO, fontWeight: 700, fontSize: 36, color: '#fff' }}>{title}</span>
      </div>
      <div style={{ padding: '12px 18px' }}>
        {items.map((item, i) => {
          const p = enter(frame, fps, 5 + i * 3, 'snappy');
          const from = item.at * fps;
          const on = item.at < 0 ? 0 : draw(frame, from, 8);
          const heading = item.title.startsWith('#');
          const iconColor = kind === 'tarefas' && on ? '#6FE3A5' : on ? '#fff' : '#8F8AB8';
          return (
            <div key={i} style={{ position: 'relative', height: ROW, display: 'flex', alignItems: 'center', gap: 20, padding: '0 22px', opacity: Math.min(1, p) * (heading || on ? 1 : 0.62), transform: `translateX(${(1 - p) * 60}px)` }}>
              <div style={{ position: 'absolute', inset: '5px 0', borderRadius: 18, background: `linear-gradient(100deg, ${alpha(W.blue, 0.75)}, ${alpha(W.violet, 0.75)})`, border: `2px solid ${alpha('#FFFFFF', 0.35)}`, boxSizing: 'border-box', clipPath: `inset(0 ${(1 - on) * 100}% 0 0)` }} />
              {heading ? null : (
                <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={kind === 'tarefas' ? 4 : 2.2} strokeLinecap="round" strokeLinejoin="round" style={{ position: 'relative', flexShrink: 0 }}>
                  {kind === 'pasta' ? <path d="M6 2h8l5 5v15H6zM14 2v5h5" /> : null}
                  {kind === 'tarefas' ? <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - on} /> : null}
                  {kind === 'arquivo' ? <path d="M9 6l6 6-6 6" /> : null}
                </svg>
              )}
              <span style={{ position: 'relative', fontFamily: MONO, fontWeight: 700, whiteSpace: 'nowrap', fontSize: fitText(item.title, item.sub ? 380 : 780, 46, 0.61), color: heading ? '#FF9BFF' : '#fff' }}>{item.title}</span>
              {item.sub ? <span style={{ position: 'relative', marginLeft: 'auto', fontFamily: BODY, fontWeight: 600, whiteSpace: 'nowrap', fontSize: fitText(item.sub, 420, 40, 0.54), color: '#E6E2FF' }}>{item.sub}</span> : null}
            </div>
          );
        })}
      </div>
    </NeonFrame>
  );
};

/* ------------------------------------------------------------ Claude Code */

export const webcodeClaudeCodeSchema = z.object({
  title: z.string().default('Claude Code').describe('Nome embaixo do ícone'),
});

/** Ícone do Claude Code, do pacote Simple Icons (CC0). Marca da Anthropic: use só para citar a ferramenta. */
const CLAUDE_CODE = 'M21 10.5h3v3h-3v3h-1.5v3H18v-3h-1.5v3H15v-3H9v3H7.5v-3H6v3H4.5v-3H3v-3H0v-3h3v-6h18Zm-15 0h1.5v-3H6Zm10.5 0H18v-3h-1.5z';
const CLAY = '#D97757';
const CODE_BARS = [0.42, 0.7, 0.55, 0.8, 0.34, 0.62, 0.48];

/** A janela de código abre atrás, se escrevendo, e o ícone do Claude Code cai na frente. */
export const WebcodeClaudeCode: React.FC<z.infer<typeof webcodeClaudeCodeSchema> & BaseMotionProps> = ({ title, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 8, 'bouncy');
  const name = enter(frame, fps, 15, 'snappy');
  const h = 530;
  return (
    <NeonFrame
      width={920}
      height={h}
      durationInFrames={durationInFrames}
      lift={height / 2 - height * ABOVE} from={-500}
      outside={
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 60 }}>
          <svg width={300} height={215} viewBox="0 4 24 16" style={{ transform: `translateY(${(1 - p) * -260}px) scale(${p}) rotate(${(1 - p) * -14}deg)`, filter: `drop-shadow(0 0 40px ${alpha(CLAY, 0.65)})` }}>
            <path d={CLAUDE_CODE} fill={CLAY} />
          </svg>
          <div style={{ marginTop: 22, fontFamily: DISPLAY, fontWeight: 900, letterSpacing: '-0.04em', fontSize: fitText(title, 800, 118, 0.62), color: '#fff', opacity: Math.min(1, name), transform: `translateY(${(1 - name) * 50}px)`, textShadow: '0 6px 30px #000' }}>{title}</div>
        </div>
      }
    >
      <div style={{ height: 80, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', background: 'rgba(255,255,255,0.06)' }}>
        <WindowDots />
      </div>
      <div style={{ padding: '26px 40px', opacity: 0.32 }}>
        {CODE_BARS.map((w, i) => (
          <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 32, marginLeft: (i % 3) * 50 }}>
            <span style={{ width: 620 * w * draw(frame, 4 + i * 4, 10), height: 24, borderRadius: 12, background: [W.cyan, W.violet, W.magenta][i % 3] }} />
            <span style={{ width: 190 * draw(frame, 10 + i * 4, 10), height: 24, borderRadius: 12, background: '#8F8AB8' }} />
          </div>
        ))}
      </div>
    </NeonFrame>
  );
};
