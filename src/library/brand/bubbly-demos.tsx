import React, { useId } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { draw, fitText } from '../ad/base';
import { sceneFields } from '../scenes/base';
import { fontFamily } from '../type/fonts';
import { mergeEm, parseRich } from '../type/rich';
import { BOLHA_RATIO, Bolha } from './Bolha';
import { BubbleField, Burst, SoapBubble } from './bubbles';
import { BubblyBackdrop, FILM, glass } from './bubbly';
import { BUBBLY as C } from './colors';

/** Itens que mostram o dia a dia com a Bubbly: conversa, aviso, mês, chamada final e o céu da Bolha. */

const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');

/** Gelatina depois de um impacto: vai e volta perdendo força, de 0 a 1 em `t`. */
const jellyAt = (t: number, swings: number, force: number) => {
  const k = Math.min(1, Math.max(0, t));
  return Math.sin(k * Math.PI * swings) * (1 - k) * force;
};

/* --------------------------------------------------------------- conversa */

export const bubblyChatSchema = z.object({
  name: z.string().default('Marina').describe('Nome da cliente, fictício'),
  messages: z.array(z.object({ text: z.string(), me: z.boolean().default(false) })).min(1).max(3).describe('Conversa curta; "me" = enviada pelo salão'),
  status: z.string().default('Horário marcado').describe('Título do cartão que fecha a conversa'),
  time: z.string().default('Amanhã, 14:00').describe('Dia e hora no cartão'),
  service: z.string().default('Corte e escova'),
  stagger: z.number().default(0.6).describe('Segundos entre uma mensagem e outra; acompanhe a fala'),
});

/** A conversa vai subindo, com os três pontinhos, até virar um horário na agenda. */
export const BubblyChat: React.FC<z.infer<typeof bubblyChatSchema> & BaseMotionProps> = ({ name, messages, status, time, service, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const gap = stagger * fps;
  const at = (i: number) => 10 + i * gap;
  const cardAt = at(messages.length);
  const card = enter(frame, fps, cardAt, 'bouncy');
  const heights = messages.map((m) => (m.text.length > 26 ? 164 : 110));
  const H = 190 + heights.reduce((sum, h) => sum + h + 22, 0) + 232;
  const detail = `${time} · ${service}`;
  return (
    <AbsoluteFill style={{ perspective: 1800, opacity: 1 - out, fontFamily: BODY }}>
      <div style={{ position: 'absolute', left: 80, right: 80, top: (height - H) / 2, height: H, transform: `translateY(${(1 - p) * 420 - out * 60}px) rotateX(${(1 - p) * 34 + Math.sin(frame / 34) * 2}deg) rotateY(${Math.sin(frame / 27) * 3}deg)` }}>
        <div style={{ ...glass, position: 'absolute', inset: 0, borderRadius: 60, overflow: 'hidden', color: C.ink }}>
          <div style={{ height: 136, display: 'flex', alignItems: 'center', gap: 26, padding: '0 40px', background: FILM, color: '#fff' }}>
            <span style={{ width: 84, height: 84, borderRadius: 84, background: '#fff', color: C.primary, display: 'grid', placeItems: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: 48 }}>{name.slice(0, 1)}</span>
            <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 56 }}>{name}</span>
          </div>
          <div style={{ padding: '30px 36px' }}>
            {messages.map((m, i) => {
              const since = frame - at(i);
              // Os pontinhos ocupam o primeiro terço do intervalo.
              const typing = since < gap * 0.34;
              return (
                <div key={i} style={{ height: heights[i], marginBottom: 22, display: 'flex', justifyContent: m.me ? 'flex-end' : 'flex-start' }}>
                  {since >= 0 ? (
                    <div style={{ maxWidth: 700, boxSizing: 'border-box', padding: '0 34px', display: 'flex', alignItems: 'center', borderRadius: 44, [m.me ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 12, background: m.me ? `linear-gradient(150deg, #7C5CFF, ${C.primary})` : '#fff', color: m.me ? '#fff' : C.ink, border: m.me ? undefined : `3px solid ${C.line}`, boxShadow: '0 14px 30px rgba(40,24,110,0.12)', fontWeight: 700, fontSize: 42, lineHeight: '50px', transformOrigin: m.me ? '100% 100%' : '0% 100%', transform: `scale(${enter(since, fps, 0, 'bouncy')})` }}>
                      {typing
                        ? [0, 1, 2].map((d) => <span key={d} style={{ width: 18, height: 18, margin: 5, borderRadius: 18, background: 'currentColor', opacity: 0.6, transform: `translateY(${Math.sin(frame / 2.4 - d) * 7}px)` }} />)
                        : m.text}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 26, right: 26, bottom: 30, height: 200, transform: `translateY(${(1 - card) * 120}px) scale(${0.7 + card * 0.3})`, opacity: Math.min(1, card * 2) }}>
          <div style={{ position: 'absolute', right: 6, top: -186, transform: `rotate(${6 + Math.sin(frame / 18) * 4}deg) scale(${enter(frame, fps, cardAt + 5, 'bouncy')})` }}>
            <Bolha size={230} mood="feliz" />
          </div>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 46, background: `linear-gradient(100deg, ${C.primary}, #7C5CFF 45%, #C9487A)`, boxShadow: '0 30px 70px rgba(109,74,255,0.5), inset 0 8px 14px rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: 26, padding: '0 32px', color: '#fff' }}>
            <span style={{ width: 104, height: 104, borderRadius: 104, background: '#fff', color: C.primary, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, cardAt + 6, 10)} />
              </svg>
            </span>
            <span style={{ whiteSpace: 'nowrap' }}>
              <span style={{ display: 'block', fontFamily: BRAND, fontWeight: 900, fontSize: fitText(status, 620, 62, 0.58), lineHeight: 1.1 }}>{status}</span>
              <span style={{ display: 'block', marginTop: 6, fontWeight: 700, fontSize: fitText(detail, 620, 40, 0.56) }}>{detail}</span>
            </span>
          </div>
          <div style={{ position: 'absolute', left: 84, top: 100 }}>
            <Burst p={(frame - cardAt - 5) / 24} radius={70} drops={20} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ aviso */

export const bubblyAlertSchema = z.object({
  items: z
    .array(z.object({ title: z.string(), text: z.string(), time: z.string().default('agora') }))
    .min(1)
    .max(3)
    .describe('Avisos, o primeiro chega primeiro. Use nomes fictícios'),
  y: z.number().min(0).max(1).default(0.2).describe('Altura na tela (0 = topo, 1 = base)'),
  stagger: z.number().default(0.6).describe('Segundos entre um aviso e outro; acompanhe a fala'),
});

/** Avisos do app caindo numa bolha de sabão: ela estoura e o cartão abre; o novo empurra os antigos para baixo. */
export const BubblyAlert: React.FC<z.infer<typeof bubblyAlertSchema> & BaseMotionProps> = ({ items, y, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 8);
  const at = (i: number) => i * stagger * fps;
  const FALL = 9;
  const STEP = 216;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, fontFamily: BODY }}>
      {items.map((it, i) => {
        const since = frame - at(i);
        if (since < 0) return null;
        const pushed = items.slice(i + 1).reduce((sum, _, k) => sum + enter(frame, fps, at(i + 1 + k) + FALL - 3, 'snappy'), 0);
        const open = enter(since, fps, FALL, 'bouncy');
        const fall = interpolate(since, [0, FALL], [-height * y - 160, 0], { ...clamp01, easing: ease.inOut });
        return (
          <div key={i} style={{ position: 'absolute', left: width / 2, top: height * y + pushed * STEP + fall - out * 80, transform: `scale(${1 - pushed * 0.045})` }}>
            {since < FALL ? (
              <SoapBubble size={220} spin={since * 16} style={{ position: 'absolute', left: -110, top: -110 }} />
            ) : (
              <div style={{ ...glass, position: 'absolute', left: -470, top: -94, width: 940, height: 188, boxSizing: 'border-box', borderRadius: 58, display: 'flex', alignItems: 'center', gap: 26, padding: '0 36px 0 26px', color: C.ink, opacity: Math.min(1, open * 2), transform: `scale(${0.2 + open * 0.8}, ${0.5 + open * 0.5})` }}>
                <div style={{ width: 136, height: 136, borderRadius: 40, background: `linear-gradient(150deg, ${C.violet}, ${C.primary})`, display: 'grid', placeItems: 'center', flexShrink: 0, transform: `rotate(${jellyAt((since - FALL - 4) / 16, 5, 14)}deg)` }}>
                  <Bolha size={118} mood={i % 2 ? 'piscadinha' : 'feliz'} />
                </div>
                <div style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: fitText(it.title, 560, 50, 0.6) }}>{it.title}</span>
                    <span style={{ fontWeight: 700, fontSize: 30, color: C.muted }}>{it.time}</span>
                  </div>
                  <div style={{ marginTop: 4, fontWeight: 500, fontSize: fitText(it.text, 680, 40, 0.55), color: C.muted }}>{it.text}</div>
                </div>
              </div>
            )}
            <Burst p={(since - FALL) / 20} radius={110} drops={22} seed={`aviso-${i}`} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------- mês */

export const bubblyMonthSchema = z.object({
  title: z.string().default('Dezembro').describe('Nome do mês'),
  badge: z.string().default('seu mês num olhar').describe('Texto curto ao lado do título'),
  startDay: z.number().int().min(0).max(6).default(2).describe('Em que dia da semana o mês começa (0 = domingo)'),
  days: z.number().int().min(28).max(31).default(31).describe('Quantos dias o mês tem'),
  today: z.number().int().min(1).max(31).default(15).describe('Dia em que a Bolha pousa'),
});

/** O mês se enche de bolhas, dia por dia, e a Bolha pula até pousar no dia escolhido. */
export const BubblyMonth: React.FC<z.infer<typeof bubblyMonthSchema> & BaseMotionProps> = ({ title, badge, startDay, days, today, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const cell = 124;
  const weeks = Math.ceil((startDay + days) / 7);
  const H = 258 + weeks * cell;
  const at = (day: number) => 8 + day * 0.8;
  const slot = startDay + Math.min(today, days) - 1;
  const target = { x: (slot % 7) * cell + cell / 2, y: Math.floor(slot / 7) * cell + cell / 2 };
  const LAND = Math.round(at(days) + 14);
  // Pula de fora do cartão até o dia, num arco.
  const jump = interpolate(frame, [LAND - 16, LAND], [0, 1], { ...clamp01, easing: ease.inOut });
  const squash = jellyAt((frame - LAND) / 16, 3, 0.2);
  const size = 190;
  return (
    <AbsoluteFill style={{ perspective: 1800, opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 70, top: (height - H) / 2, width: 940, height: H, transform: `translateY(${(1 - p) * 420 - out * 60}px) rotateX(${(1 - p) * 38 + Math.sin(frame / 34) * 2}deg) rotateY(${(1 - p) * 18 + Math.sin(frame / 27) * 3.5}deg)` }}>
        <div style={{ ...glass, position: 'absolute', inset: 0, boxSizing: 'border-box', borderRadius: 60, padding: '40px 33px', fontFamily: BODY, color: C.ink }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 84, padding: '0 14px' }}>
            <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 70, letterSpacing: '-0.03em' }}>{title}</span>
            {badge ? <span style={{ padding: '10px 26px', borderRadius: 99, background: C.soft, color: '#5535E6', fontWeight: 700, fontSize: fitText(badge, 360, 32, 0.56), whiteSpace: 'nowrap' }}>{badge}</span> : null}
          </div>
          <div style={{ display: 'flex', height: 62, marginTop: 24, color: C.muted, fontWeight: 700, fontSize: 30 }}>
            {[...'DSTQQSS'].map((letter, i) => (
              <span key={i} style={{ width: cell, textAlign: 'center' }}>
                {letter}
              </span>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            {Array.from({ length: days }, (_, i) => {
              const k = startDay + i;
              // Domingo fica vazio; os outros dias variam de cheio a leve.
              const load = k % 7 === 0 ? 0 : random(`mes-${i}`);
              const full = load > 0.36;
              const [from, to] = load > 0.72 ? ['#F0709A', '#C9487A'] : ['#7C5CFF', C.primary];
              const d = cell * 0.82;
              return (
                <span
                  key={i}
                  style={{
                    position: 'absolute',
                    left: (k % 7) * cell + (cell - d) / 2,
                    top: Math.floor(k / 7) * cell + (cell - d) / 2,
                    width: d,
                    height: d,
                    borderRadius: d,
                    display: 'grid',
                    placeItems: 'center',
                    background: full ? `linear-gradient(150deg, ${from}, ${to})` : load ? C.soft : 'transparent',
                    color: full ? '#fff' : load ? '#5535E6' : C.muted,
                    fontFamily: BRAND,
                    fontWeight: 900,
                    fontSize: 42,
                    boxShadow: full ? 'inset 0 7px 10px rgba(255,255,255,0.45), 0 10px 20px rgba(109,74,255,0.25)' : undefined,
                    transform: `scale(${enter(frame, fps, at(i), 'bouncy')}) translateY(${Math.sin(frame / 16 + k) * 2.5}px)`,
                  }}
                >
                  {i + 1}
                </span>
              );
            })}
            <div style={{ position: 'absolute', left: target.x, top: target.y }}>
              <span style={{ position: 'absolute', left: -59, top: -59, width: 118, height: 118, boxSizing: 'border-box', borderRadius: 118, border: `7px solid ${C.rose}`, transform: `scale(${enter(frame, fps, LAND, 'bouncy')})` }} />
              <Burst p={(frame - LAND) / 22} radius={76} drops={20} />
            </div>
            {jump > 0 ? (
              // Pousa na borda de cima do dia, sem tapar o número.
              <div style={{ position: 'absolute', left: target.x - size / 2 + (1 - jump) * 560, top: target.y - size * BOLHA_RATIO - 26 - (1 - jump) * 420 - Math.sin(jump * Math.PI) * 260, transformOrigin: '50% 100%', transform: `scale(${1 + squash}, ${1 - squash}) rotate(${(1 - jump) * 40}deg)` }}>
                <Bolha size={size} mood={frame > LAND ? 'feliz' : 'surpresa'} wobble={1 + Math.abs(squash) * 14} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- chamada final */

export const bubblyCtaSchema = z.object({
  text: z.string().default('Sua agenda|*com carinho*').describe('Até 5 palavras. Destaque com *asteriscos*; "|" quebra a linha'),
  button: z.string().default('Conhecer a Bubbly').describe('Texto do botão. Sem preço'),
  tagline: z.string().default('link na bio').describe('Linha pequena embaixo do botão; vazio = sem linha'),
  background: z.enum(['marca', 'nenhum']).default('marca').describe('marca = tela cheia lavanda; nenhum = por cima do vídeo'),
  lift: z.number().min(0).max(0.2).default(0).describe('Sobe o conteúdo sem mexer no fundo (0.05 = 5% da tela), para caber a legenda'),
});

/** Fechamento: a Bolha cai em cima do botão, que amassa como gelatina e solta bolhas. */
export const BubblyCta: React.FC<z.infer<typeof bubblyCtaSchema> & BaseMotionProps> = ({ text, button, tagline, background, lift, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const full = background === 'marca';
  const out = exit(frame, durationInFrames, 9);
  const lines = parseRich(text).map(mergeEm);
  const longest = Math.max(...lines.map((l) => l.map((w) => w.text).join('').length));
  const size = Math.min(160, (width * 0.88) / (longest * 0.58));
  const btn = enter(frame, fps, 10, 'bouncy');
  const LAND = 26;
  const fall = interpolate(frame, [LAND - 12, LAND], [0, 1], { ...clamp01, easing: (t) => t * t });
  const jelly = jellyAt((frame - LAND) / 24, 4, 0.16);
  const px = 360;
  const mood = frame < LAND ? 'surpresa' : frame > durationInFrames * 0.7 ? 'piscadinha' : 'feliz';
  return (
    <AbsoluteFill style={{ opacity: 1 - out, overflow: 'hidden' }}>
      {full ? (
        <AbsoluteFill style={{ opacity: Math.min(1, frame / 6) }}>
          <BubblyBackdrop />
          <BubbleField count={18} seed="chamada" max={190} />
        </AbsoluteFill>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: height * (0.25 - lift), transform: 'translateY(-50%)', textAlign: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: size, lineHeight: 1.14, letterSpacing: '-0.035em', color: full ? C.ink : '#fff', filter: full ? undefined : 'drop-shadow(0 8px 22px rgba(23,17,64,0.7))' }}>
        {lines.map((l, i) => {
          const p = enter(frame, fps, 2 + i * 5, 'bouncy');
          return (
            <div key={i} style={{ opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 120}px) scale(${0.7 + p * 0.3})`, whiteSpace: 'pre' }}>
              {l.map((w, k) => (
                <span key={k} style={w.em ? { color: full ? C.primary : '#D9CFFF' } : undefined}>
                  {w.text}
                </span>
              ))}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: width / 2, top: height * (0.6 - lift) }}>
        <div style={{ position: 'absolute', transform: `translate(-50%,-50%) scale(${btn * (1 + jelly * 0.7)}, ${btn * (1 - jelly)})`, padding: '44px 76px', borderRadius: 999, background: `linear-gradient(100deg, ${C.primary}, #7C5CFF 45%, #C9487A)`, color: '#fff', fontFamily: BRAND, fontWeight: 900, fontSize: fitText(button, 680, 72, 0.56), whiteSpace: 'nowrap', boxShadow: '0 34px 80px rgba(109,74,255,0.55), inset 0 10px 16px rgba(255,255,255,0.5), inset 0 -12px 20px rgba(59,34,184,0.4)', overflow: 'hidden' }}>
          {button}
          {frame > 34 ? <span style={{ position: 'absolute', top: -40, bottom: -40, width: 110, left: `${(((frame - 34) * 3.4) % 190) - 30}%`, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)' }} /> : null}
        </div>
        {/* Sentada na borda de cima do botão */}
        <div style={{ position: 'absolute', left: -px / 2, top: -px * BOLHA_RATIO - 66 - (1 - fall) * height * 0.75 + jelly * 60, transformOrigin: '50% 100%', transform: `scale(${1 + jelly}, ${1 - jelly}) rotate(${frame > LAND ? Math.sin(frame / 20) * 3 : 0}deg)` }}>
          <Bolha size={px} mood={mood} wobble={1.2 + Math.abs(jelly) * 18} look={[0, 6]} />
        </div>
        <Burst p={(frame - LAND) / 26} radius={230} drops={30} seed="chamada" />
        {tagline ? <div style={{ position: 'absolute', top: 120, transform: 'translateX(-50%)', fontFamily: BODY, fontWeight: 700, fontSize: 48, whiteSpace: 'nowrap', color: full ? C.muted : '#fff', textShadow: full ? undefined : '0 4px 22px rgba(23,20,43,0.8)', opacity: draw(frame, 30, 12) }}>{tagline}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ cenário céu */

export const sceneBubblySkySchema = z.object({
  ...sceneFields,
  theme: z.enum(['claro', 'noite']).default('claro').describe('claro = céu lavanda de dia (use título roxo); noite = céu roxo com lua e estrelas (use título branco)'),
  mascot: z.boolean().default(true).describe('A Bolha passa voando pela frente, perto da base'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});
type SkyProps = z.infer<typeof sceneBubblySkySchema> & BaseMotionProps;

/** Nuvem fofa no mesmo traço da Bolha, com luz em cima e lilás embaixo. */
const Cloud: React.FC<{ width: number; night: boolean; style?: React.CSSProperties }> = ({ width, night, style }) => {
  const id = useId();
  const [top, middle, base] = night ? ['#9C86FF', '#6A4BE0', '#3D2599'] : ['#FFFFFF', '#F4F0FF', '#CFC2FF'];
  return (
    <svg viewBox="0 0 400 220" width={width} height={width * 0.55} style={{ position: 'absolute', overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={10} x2={0} y2={210}>
          <stop offset="0" stopColor={top} />
          <stop offset="0.55" stopColor={middle} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`}>
        <circle cx={92} cy={138} r={64} />
        <circle cx={178} cy={92} r={84} />
        <circle cx={274} cy={114} r={72} />
        <circle cx={334} cy={154} r={50} />
        <rect x={60} y={120} width={300} height={84} rx={42} />
      </g>
      <ellipse cx={150} cy={38} rx={34} ry={11} transform="rotate(-24 150 38)" fill="#fff" opacity={night ? 0.35 : 0.95} />
    </svg>
  );
};

/** Faixa de nuvens correndo de lado, sem fim. `pace` em pixels por segundo. */
const CloudRow: React.FC<{ seed: string; y: number; size: number; pace: number; count: number; night: boolean; opacity?: number }> = ({ seed, y, size, pace, count, night, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const track = width + size * 2;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const r = (k: string) => random(`${seed}-${k}-${i}`);
        const x = (((i + r('x') * 0.5) / count) * track + (frame / fps) * pace) % track;
        return <Cloud key={i} width={size * (0.75 + r('w') * 0.5)} night={night} style={{ left: x - size * 1.1, top: height * y + (r('y') - 0.5) * size * 0.35 + Math.sin(frame / 30 + i * 2) * 8, opacity }} />;
      })}
    </>
  );
};

export const SceneBubblySky: React.FC<SkyProps> = ({ theme, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const night = theme === 'noite';
  const rise = enter(frame, fps, 0, 'smooth');
  const orb = 330;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: night ? `linear-gradient(180deg, #140B38, ${C.night} 35%, #4A2BC4 100%)` : 'linear-gradient(180deg, #A996FF, #D9CCFF 38%, #FFD9E6 78%, #FFC0D5)' }}>
      {night
        ? Array.from({ length: 60 }, (_, i) => {
            const d = 3 + random(`e-d${i}`) * 7;
            return <span key={i} style={{ position: 'absolute', left: `${random(`e-x${i}`) * 100}%`, top: `${random(`e-y${i}`) * 70}%`, width: d, height: d, borderRadius: d, background: i % 4 ? '#fff' : C.pink, opacity: 0.25 + 0.75 * Math.abs(Math.sin((frame * speed) / 18 + i * 1.7)) }} />;
          })
        : null}
      <div style={{ position: 'absolute', left: width * 0.64, top: height * 0.07 + (1 - rise) * 360, width: orb, height: orb }}>
        {[2.3, 1.65].map((k, i) => (
          <div key={k} style={{ position: 'absolute', inset: (orb * (1 - k * (1 + Math.sin(frame / 20 + i) * 0.03))) / 2, borderRadius: '50%', background: night ? 'rgba(185,166,255,0.14)' : 'rgba(255,255,255,0.28)' }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: night ? 'radial-gradient(circle at 35% 30%, #fff, #E3DAFF 55%, #B9A6FF)' : `radial-gradient(circle at 35% 30%, #fff, #FFE3EC 50%, ${C.pink})`, boxShadow: `0 0 120px ${night ? C.lilac : '#fff'}` }} />
      </div>
      <CloudRow seed="longe" y={0.12} size={300} pace={22 * speed} count={4} night={night} opacity={0.65} />
      <CloudRow seed="meio" y={0.3} size={460} pace={44 * speed} count={4} night={night} opacity={0.85} />
      <CloudRow seed="perto" y={0.58} size={620} pace={70 * speed} count={4} night={night} />
      <CloudRow seed="chao" y={0.78} size={820} pace={54 * speed} count={5} night={night} />
    </AbsoluteFill>
  );
};

/** Na frente do vídeo: nuvens só na base, e a Bolha atravessando a tela por cima delas. */
export const SceneBubblySkyFront: React.FC<SkyProps> = ({ theme, mascot, speed, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = enter(frame, fps, 4, 'smooth') * (1 - exit(frame, durationInFrames, 8));
  const x = interpolate(frame, [10, Math.max(40, durationInFrames - 10)], [-0.3, 1.05]) * width;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', transform: `translateY(${(1 - p) * 400}px)` }}>
      {mascot ? (
        <div style={{ position: 'absolute', left: x, top: height * 0.8 + Math.sin(frame / 11) * 34, transform: `rotate(${Math.cos(frame / 11) * 9}deg)` }}>
          <Bolha size={230} mood="feliz" wobble={1.6} />
        </div>
      ) : null}
      <CloudRow seed="frente" y={0.89} size={560} pace={110 * speed} count={5} night={theme === 'noite'} />
    </AbsoluteFill>
  );
};
