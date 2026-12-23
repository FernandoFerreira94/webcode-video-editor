import React from 'react';
import { Img, interpolate, staticFile } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter } from '../core/motion';
import { useTokens } from '../core/style-context';
import type { StyleTokens } from '../core/tokens';
import { GlassIcon, glassIcons } from './icons';
import { formatNumber, trendPoints } from './shape';

export const glassThemes = ['escuro', 'claro'] as const;
export type GlassTheme = (typeof glassThemes)[number];

/** Conteúdo de um cartão de vidro: os mesmos campos no cartão solto e nas paradas da câmera contínua. */
export const cardFields = {
  content: z
    .enum(['numero', 'barras', 'anel', 'chave', 'aviso', 'lista', 'imagem'])
    .default('numero')
    .describe('numero = valor que conta com gráfico de linha; barras = comparação; anel = porcentagem; chave = botão que liga; aviso = ícone, frase e valor; lista = itens com certo; imagem = print ou foto'),
  title: z.string().default('Faturamento do mês'),
  sub: z.string().default('').describe('Linha menor, em cima do título (embaixo dele no aviso e na chave)'),
  icon: z.enum(glassIcons).default('nenhum'),
  value: z.number().default(0).describe('Número grande, ou porcentagem de 0 a 100 no anel'),
  prefix: z.string().default(''),
  suffix: z.string().default(''),
  decimals: z.number().int().min(0).max(2).default(0),
  trend: z.enum(['sobe', 'desce', 'nenhum']).default('sobe').describe('Linha do gráfico, só no número'),
  items: z.array(z.object({ label: z.string(), value: z.number().default(0) })).default([]).describe('Barras, legenda do anel ou linhas da lista (até 5)'),
  src: z.string().default('').describe('Só na imagem: arquivo em public/ ou endereço'),
};
const cardSchema = z.object(cardFields);
export type GlassCardData = z.infer<typeof cardSchema>;

export type Tone = { ink: string; soft: string; line: string; fill: string; edge: string; shadow: string; primary: string; accent: string };

/** Verde e vermelho de alta e queda têm sentido próprio: não seguem a cor da marca. */
const UP = '#34C759';
const DOWN = '#FF453A';

export const toneOf = (theme: GlassTheme, t: StyleTokens): Tone => {
  const brand = { primary: t.colors.primary, accent: t.colors.accent };
  return theme === 'claro'
    ? { ink: '#1D1D1F', soft: 'rgba(29,29,31,0.6)', line: 'rgba(29,29,31,0.1)', fill: 'linear-gradient(160deg, rgba(255,255,255,0.86), rgba(255,255,255,0.66))', edge: 'rgba(255,255,255,0.95)', shadow: '0 50px 110px -20px rgba(40,44,70,0.32), 0 8px 24px rgba(40,44,70,0.1)', ...brand }
    : { ink: '#FFFFFF', soft: 'rgba(255,255,255,0.66)', line: 'rgba(255,255,255,0.14)', fill: 'linear-gradient(160deg, rgba(54,56,66,0.66), rgba(20,21,28,0.72))', edge: 'rgba(255,255,255,0.3)', shadow: '0 50px 110px -10px rgba(0,0,0,0.6)', ...brand };
};

/**
 * Placa de vidro. O desfoque do fundo (backdrop-filter) só enxerga o vídeo se nenhum elemento acima tiver
 * filter ou opacity: por isso entrada, giro e saída vão em `style`, na própria placa.
 */
export const GlassPanel: React.FC<{ tone: Tone; width: number; sheen: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ tone, width, sheen, style, children }) => (
  <div
    style={{
      position: 'relative',
      width,
      boxSizing: 'border-box',
      padding: 48,
      borderRadius: 52,
      overflow: 'hidden',
      background: tone.fill,
      backdropFilter: 'blur(34px) saturate(1.6)',
      boxShadow: `${tone.shadow}, inset 0 2px 1px ${tone.edge}, inset 0 0 0 1.5px ${tone.line}`,
      color: tone.ink,
      ...style,
    }}
  >
    <div style={{ position: 'absolute', top: '-60%', bottom: '-60%', left: `${interpolate(sheen, [0, 1], [-60, 130])}%`, width: '34%', transform: 'rotate(18deg)', background: `linear-gradient(90deg, transparent, ${tone.edge}, transparent)`, opacity: 0.32 }} />
    <div style={{ position: 'relative' }}>{children}</div>
  </div>
);

const grow = (frame: number, fps: number, delay: number, seconds = 0.9) =>
  interpolate(frame, [delay, delay + seconds * fps], [0, 1], { ...clamp01, easing: ease.expoOut });

const Heading: React.FC<{ card: GlassCardData; tone: Tone }> = ({ card, tone }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
    <GlassIcon name={card.icon} size={84} color={tone.primary} />
    <div style={{ minWidth: 0 }}>
      {card.sub ? <div style={{ fontSize: 32, fontWeight: 500, color: tone.soft, marginBottom: 4 }}>{card.sub}</div> : null}
      <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.12 }}>{card.title}</div>
    </div>
  </div>
);

const NumberBody: React.FC<BodyProps> = ({ card, tone, frame, fps, width }) => {
  const p = grow(frame, fps, 3, 1.2);
  const color = card.trend === 'desce' ? DOWN : UP;
  const w = width - 96;
  const h = 210;
  const points = trendPoints(card.trend === 'desce').map(([x, y]) => [x * (w - 20) + 4, h - 14 - y * (h - 34)] as const);
  const head = Math.max(1, p * (points.length - 1));
  const shown = points.slice(0, Math.floor(head) + 1);
  const next = points[Math.min(points.length - 1, Math.floor(head) + 1)];
  const last = shown[shown.length - 1];
  const k = head - Math.floor(head);
  const tip = [last[0] + (next[0] - last[0]) * k, last[1] + (next[1] - last[1]) * k];
  const path = `M${[...shown, tip].map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join('L')}`;
  // Enquanto conta depressa o número fica borrado, como um painel girando.
  const blur = (1 - p) * 7;
  return (
    <>
      <Heading card={card} tone={tone} />
      <div style={{ fontSize: 124, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1.15, marginTop: 14, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', filter: blur > 0.4 ? `blur(${blur}px)` : undefined }}>
        {card.prefix}
        {formatNumber(card.value * (card.trend === 'desce' ? 1.6 - 0.6 * p : p), card.decimals)}
        {card.suffix}
      </div>
      {card.trend === 'nenhum' ? null : (
        <svg width={w} height={h} style={{ display: 'block', marginTop: 16, overflow: 'visible' }}>
          <path d={`${path}L${tip[0]},${h}L${points[0][0]},${h}Z`} fill={color} opacity={0.16} />
          <path d={path} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={tip[0]} cy={tip[1]} r={22} fill={color} opacity={0.25} />
          <circle cx={tip[0]} cy={tip[1]} r={11} fill="#fff" stroke={color} strokeWidth={5} />
        </svg>
      )}
    </>
  );
};

const BarsBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => {
  const items = card.items.slice(0, 5);
  const max = Math.max(1, ...items.map((i) => i.value));
  const best = items.findIndex((i) => i.value === max);
  return (
    <>
      <Heading card={card} tone={tone} />
      <div style={{ display: 'grid', gap: 30, marginTop: 38 }}>
        {items.map((item, i) => {
          const p = grow(frame, fps, 3 + i * 4);
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 38, fontWeight: 500, marginBottom: 12 }}>
                <span>{item.label}</span>
                <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {card.prefix}
                  {formatNumber(item.value * p, card.decimals)}
                  {card.suffix}
                </span>
              </div>
              <div style={{ height: 18, borderRadius: 9, background: tone.line, overflow: 'hidden' }}>
                <div style={{ width: `${(100 * item.value * p) / max}%`, height: '100%', borderRadius: 9, background: i === best ? tone.primary : tone.soft }} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

const RingBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => {
  const p = grow(frame, fps, 3, 1.2);
  const R = 108;
  const length = 2 * Math.PI * R;
  const value = Math.min(100, Math.max(0, card.value));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
      <div style={{ position: 'relative', width: 256, height: 256, flexShrink: 0 }}>
        <svg width={256} height={256} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={128} cy={128} r={R} fill="none" stroke={tone.line} strokeWidth={30} />
          <circle cx={128} cy={128} r={R} fill="none" stroke={tone.primary} strokeWidth={30} strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - (value / 100) * p)} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 64, fontWeight: 700, letterSpacing: '-0.04em' }}>{Math.round(value * p)}%</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Heading card={card} tone={tone} />
        {card.items.slice(0, 3).map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginTop: 18, fontSize: 34, color: tone.soft, opacity: grow(frame, fps, 10 + i * 4, 0.4) }}>
            <span>{item.label}</span>
            <span style={{ color: tone.ink, fontWeight: 700 }}>{formatNumber(item.value, card.decimals)}{card.suffix}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Aviso e chave: uma linha só, com ícone, frase e o que fica à direita. */
const RowBody: React.FC<BodyProps & { right: React.ReactNode }> = ({ card, tone, right }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
    <GlassIcon name={card.icon} size={104} color={tone.primary} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.12 }}>{card.title}</div>
      {card.sub ? <div style={{ fontSize: 34, fontWeight: 500, color: tone.soft, marginTop: 6 }}>{card.sub}</div> : null}
    </div>
    {right}
  </div>
);

const Toggle: React.FC<{ p: number; tone: Tone }> = ({ p, tone }) => (
  <div style={{ position: 'relative', width: 136, height: 80, borderRadius: 40, background: tone.line, flexShrink: 0, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, background: UP, opacity: Math.min(1, Math.max(0, p)) }} />
    <div style={{ position: 'absolute', top: 6, left: 6 + 56 * p, width: 68, height: 68, borderRadius: 34, background: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }} />
  </div>
);

const ListBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => (
  <>
    <Heading card={card} tone={tone} />
    <div style={{ display: 'grid', gap: 26, marginTop: 34 }}>
      {card.items.slice(0, 5).map((item, i) => {
        const p = enter(frame, fps, 4 + i * 6, 'bouncy');
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 42, fontWeight: 500, opacity: grow(frame, fps, 2 + i * 6, 0.35) }}>
            <svg width={56} height={56} viewBox="0 0 56 56" style={{ transform: `scale(${p})`, flexShrink: 0 }}>
              <circle cx={28} cy={28} r={28} fill={UP} />
              <path d="M16 29l8 8 16-17" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {item.label}
          </div>
        );
      })}
    </div>
  </>
);

type BodyProps = { card: GlassCardData; tone: Tone; frame: number; fps: number; width: number };

/** O que vai dentro da placa. `frame` conta desde que ela pode começar a se mexer; `tapFrame`, quando a chave é tocada. */
export const CardBody: React.FC<BodyProps & { tapFrame: number }> = ({ tapFrame, ...props }) => {
  const { card, tone, frame, fps, width } = props;
  switch (card.content) {
    case 'numero':
      return <NumberBody {...props} />;
    case 'barras':
      return <BarsBody {...props} />;
    case 'anel':
      return <RingBody {...props} />;
    case 'lista':
      return <ListBody {...props} />;
    case 'chave':
      return <RowBody {...props} right={<Toggle p={enter(frame, fps, tapFrame, 'snappy')} tone={tone} />} />;
    case 'aviso':
      return (
        <RowBody
          {...props}
          right={
            card.value ? (
              <div style={{ fontSize: 46, fontWeight: 700, color: UP, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                {card.prefix}
                {formatNumber(card.value * grow(frame, fps, 3), card.decimals)}
                {card.suffix}
              </div>
            ) : null
          }
        />
      );
    case 'imagem':
      return card.src ? (
        <Img src={/^https?:/.test(card.src) ? card.src : staticFile(card.src)} style={{ display: 'block', width: width - 96, maxHeight: 900, objectFit: 'cover', objectPosition: 'top', borderRadius: 28 }} />
      ) : (
        <Heading card={card} tone={tone} />
      );
  }
};

/** Título em que cada palavra nasce do desfoque, uma depois da outra. */
export const FocusText: React.FC<{ text: string; frame: number; size: number; color: string; weight?: number; delay?: number }> = ({ text, frame, size, color, weight = 700, delay = 0 }) => {
  const { fonts } = useTokens();
  return (
    <div style={{ fontFamily: fonts.body, fontSize: size, fontWeight: weight, letterSpacing: '-0.04em', lineHeight: 1.08, color, textAlign: 'center' }}>
      {text.split(' ').map((word, i) => {
        const p = interpolate(frame, [delay + i * 3, delay + i * 3 + 12], [0, 1], { ...clamp01, easing: ease.out });
        return (
          <React.Fragment key={i}>
            <span style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 0.25}em)`, filter: p < 1 ? `blur(${(1 - p) * 0.22 * size}px)` : undefined }}>{word}</span>{' '}
          </React.Fragment>
        );
      })}
    </div>
  );
};
