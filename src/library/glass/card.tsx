import React, { useLayoutEffect, useRef, useState } from 'react';
import { Img, interpolate, staticFile } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter } from '../core/motion';
import { LiquidGlass } from '../liquid/LiquidGlass';
import { isLight } from '../scenes/base';
import { GlassIcon, glassIcons } from './icons';
import type { Tone } from './materials';
import { formatNumber, parseEmphasis, trendPoints } from './shape';

/** Conteúdo de um cartão de vidro: os mesmos campos no cartão solto e nas paradas da câmera contínua. */
export const cardFields = {
  content: z
    .enum(['numero', 'barras', 'anel', 'chave', 'aviso', 'lista', 'conversa', 'colunas', 'comparar', 'depoimento', 'oferta', 'imagem'])
    .default('numero')
    .describe('numero = valor que conta com gráfico de linha; barras = comparação; anel = porcentagem; chave = botão que liga; aviso = ícone, frase e valor; lista = itens com certo; conversa = balões que chegam; colunas = gráfico em pé, com a maior acesa; comparar = antes e depois; depoimento = estrelas, frase e autor; oferta = preço antigo riscado, preço novo e vantagens; imagem = print ou foto'),
  title: z.string().default('Faturamento do mês'),
  sub: z.string().default('').describe('Linha menor, em cima do título (embaixo dele no aviso e na chave)'),
  icon: z.enum(glassIcons).default('nenhum'),
  value: z.number().default(0).describe('Número grande; porcentagem de 0 a 100 no anel; estrelas de 0 a 5 no depoimento; preço novo na oferta'),
  prefix: z.string().default(''),
  suffix: z.string().default(''),
  decimals: z.number().int().min(0).max(2).default(0),
  trend: z.enum(['sobe', 'desce', 'nenhum']).default('sobe').describe('Linha do gráfico, só no número'),
  items: z.array(z.object({ label: z.string(), value: z.number().default(0) })).default([]).describe('Barras, legenda do anel ou linhas da lista (até 5; value -1 = com X vermelho); colunas (até 7); balões da conversa (até 4, value 1 = enviado por você); comparar: antes e depois; oferta: preço antigo em value e depois as vantagens'),
  src: z.string().default('').describe('Só na imagem: arquivo em public/ ou endereço'),
};
const cardSchema = z.object(cardFields);
export type GlassCardData = z.infer<typeof cardSchema>;

/**
 * Placa de vidro. O desfoque do fundo (backdrop-filter) só enxerga o vídeo se nenhum elemento acima tiver
 * filter ou opacity: por isso entrada, giro e saída vão em `style`, na própria placa.
 */
export const GlassPanel: React.FC<{ tone: Tone; width: number; sheen: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ tone, width, sheen, style, children }) =>
  tone.liquid ? <LiquidPanel {...{ tone, width, style, children }} /> : (
  <div
    style={{
      position: 'relative',
      width,
      boxSizing: 'border-box',
      padding: 48,
      overflow: 'hidden',
      ...tone.panel,
      color: tone.ink,
      ...style,
    }}
  >
    {tone.sheen ? (
      <div style={{ position: 'absolute', top: '-60%', bottom: '-60%', left: `${interpolate(sheen, [0, 1], [-60, 130])}%`, width: '34%', transform: 'rotate(18deg)', background: `linear-gradient(90deg, transparent, ${tone.sheen}, transparent)`, opacity: 0.32 }} />
    ) : null}
    <div style={{ position: 'relative' }}>{children}</div>
  </div>
);

/** Placa de vidro líquido. O filtro precisa da altura em px, que só se sabe depois de o conteúdo existir. */
const LiquidPanel: React.FC<{ tone: Tone; width: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ tone, width, style, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  // Roda antes de o quadro ser pintado, então o vidro nunca aparece com o tamanho antigo.
  useLayoutEffect(() => {
    const now = ref.current?.offsetHeight ?? 0;
    if (now !== height) setHeight(now);
  });
  const { opacity = 1, ...move } = style ?? {};
  return (
    <div ref={ref} style={{ position: 'relative', width, boxSizing: 'border-box', padding: 52, ...tone.panel, color: tone.ink, ...move }}>
      <LiquidGlass width={width} height={height} drops={[{ x: 0, y: 0, w: width, h: height, r: Number(tone.panel.borderRadius) }]} opacity={Number(opacity)} {...tone.liquid} />
      <div style={{ position: 'relative', opacity }}>{children}</div>
    </div>
  );
};

const grow = (frame: number, fps: number, delay: number, seconds = 0.9) =>
  interpolate(frame, [delay, delay + seconds * fps], [0, 1], { ...clamp01, easing: ease.expoOut });

const Heading: React.FC<{ card: GlassCardData; tone: Tone }> = ({ card, tone }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
    <GlassIcon name={card.icon} size={84} tone={tone} />
    <div style={{ minWidth: 0 }}>
      {card.sub ? <div style={{ fontSize: 32, fontWeight: 500, color: tone.soft, marginBottom: 4 }}>{card.sub}</div> : null}
      <div style={{ fontSize: 46, lineHeight: 1.12, ...tone.title }}>{card.title}</div>
    </div>
  </div>
);

const NumberBody: React.FC<BodyProps> = ({ card, tone, frame, fps, width }) => {
  const p = grow(frame, fps, 3, 1.2);
  const color = card.trend === 'desce' ? tone.down : tone.up;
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
      <div style={{ fontSize: 124, lineHeight: 1.15, ...tone.figure, marginTop: 14, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', filter: blur > 0.4 ? `blur(${blur}px)` : undefined }}>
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
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...tone.figure, fontSize: 64 }}>{Math.round(value * p)}%</div>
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
    <GlassIcon name={card.icon} size={104} tone={tone} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 46, lineHeight: 1.12, ...tone.title }}>{card.title}</div>
      {card.sub ? <div style={{ fontSize: 34, fontWeight: 500, color: tone.soft, marginTop: 6 }}>{card.sub}</div> : null}
    </div>
    {right}
  </div>
);

const Toggle: React.FC<{ p: number; tone: Tone }> = ({ p, tone }) => (
  <div style={{ position: 'relative', width: 136, height: 80, borderRadius: 40, background: tone.line, flexShrink: 0, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, background: tone.up, opacity: Math.min(1, Math.max(0, p)) }} />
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
              <circle cx={28} cy={28} r={28} fill={item.value < 0 ? tone.down : tone.up} />
              <path d={item.value < 0 ? 'M19 19l18 18M37 19L19 37' : 'M16 29l8 8 16-17'} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {item.label}
          </div>
        );
      })}
    </div>
  </>
);

/** Balões: os recebidos à esquerda, os seus à direita. Quem escreve mostra os três pontinhos antes. */
const ChatBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => (
  <>
    <Heading card={card} tone={tone} />
    <div style={{ display: 'grid', gap: 22, marginTop: 36 }}>
      {card.items.slice(0, 4).map((item, i) => {
        const at = 4 + i * 0.62 * fps;
        const p = enter(frame, fps, at, 'bouncy');
        const mine = item.value > 0;
        const typing = !mine && i > 0 && frame < at + 0.4 * fps;
        return (
          <div
            key={i}
            style={{
              justifySelf: mine ? 'end' : 'start',
              maxWidth: '84%',
              padding: '22px 32px',
              borderRadius: 38,
              [mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 10,
              background: mine ? tone.primary : tone.line,
              color: mine ? (isLight(tone.primary) ? '#111' : '#fff') : tone.ink,
              fontSize: 40,
              fontWeight: 500,
              lineHeight: 1.25,
              opacity: frame < at ? 0 : 1,
              transform: `scale(${0.6 + 0.4 * p})`,
              transformOrigin: mine ? '100% 100%' : '0% 100%',
            }}
          >
            {typing ? [0, 1, 2].map((d) => <span key={d} style={{ display: 'inline-block', width: 14, height: 14, margin: '0 5px', borderRadius: 7, background: tone.soft, transform: `translateY(${Math.sin(frame / 3 - d) * 6}px)` }} />) : item.label}
          </div>
        );
      })}
    </div>
  </>
);

const ColumnsBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => {
  const items = card.items.slice(0, 7);
  const max = Math.max(1, ...items.map((i) => i.value));
  const best = items.findIndex((i) => i.value === max);
  return (
    <>
      <Heading card={card} tone={tone} />
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20, height: 400, marginTop: 34 }}>
        {items.map((item, i) => {
          const p = enter(frame, fps, 3 + i * 3, 'smooth');
          return (
            <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 32, fontWeight: 500, color: i === best ? tone.ink : tone.soft }}>
              <div style={{ fontWeight: 700, marginBottom: 10, whiteSpace: 'nowrap', opacity: i === best ? grow(frame, fps, 12 + i * 3, 0.4) : 0 }}>
                {card.prefix}
                {formatNumber(item.value, card.decimals)}
                {card.suffix}
              </div>
              <div style={{ height: Math.max(6, (290 * item.value * p) / max), borderRadius: 16, background: i === best ? tone.primary : tone.line }} />
              <div style={{ marginTop: 14 }}>{item.label}</div>
            </div>
          );
        })}
      </div>
    </>
  );
};

/** Antes e depois: o antigo perde a cor quando o novo chega. */
const CompareBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => {
  const [before, after] = card.items;
  const turn = Math.round(0.7 * fps);
  const p = enter(frame, fps, turn, 'bouncy');
  const cross = grow(frame, fps, turn, 0.4);
  const cell = (item: { label: string }, value: number, strike = 0): React.ReactNode => (
    <>
      <div style={{ fontSize: 34, fontWeight: 500, marginBottom: 8 }}>{item.label}</div>
      <div style={{ position: 'relative', width: 'fit-content', whiteSpace: 'nowrap', lineHeight: 1.1, ...tone.figure, fontSize: 86 }}>
        {card.prefix}
        {formatNumber(value, card.decimals)}
        {card.suffix}
        <div style={{ position: 'absolute', left: -6, top: '50%', width: `calc(${strike} * (100% + 12px))`, height: 8, borderRadius: 4, background: tone.down }} />
      </div>
    </>
  );
  return (
    <>
      <Heading card={card} tone={tone} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 38 }}>
        {before ? (
          <div style={{ padding: '32px 34px', borderRadius: 32, background: tone.line, opacity: 1 - 0.45 * cross }}>
            {cell(before, before.value, cross)}
          </div>
        ) : null}
        {after ? (
          <div style={{ padding: '32px 34px', borderRadius: 32, background: tone.primary, color: isLight(tone.primary) ? '#111' : '#fff', opacity: Math.min(1, p * 2), transform: `scale(${0.7 + 0.3 * p})` }}>
            {cell(after, after.value * grow(frame, fps, turn, 0.8))}
          </div>
        ) : null}
      </div>
    </>
  );
};

const STAR = 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z';

const ReviewBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => (
  <>
    <div style={{ display: 'flex', gap: 14 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={74} height={74} viewBox="0 0 24 24" style={{ transform: `scale(${enter(frame, fps, 3 + i * 3, 'bouncy')})` }}>
          <path d={STAR} fill={i < Math.round(card.value) ? '#FFB800' : tone.line} />
        </svg>
      ))}
    </div>
    <div style={{ margin: '30px 0 26px', lineHeight: 1.22, ...tone.title, fontSize: 58 }}>
      {card.title.split(' ').map((word, i) => (
        <span key={i} style={{ opacity: 0.18 + 0.82 * grow(frame, fps, 10 + i * 2.5, 0.35) }}>{word} </span>
      ))}
    </div>
    {card.sub ? <div style={{ fontSize: 36, fontWeight: 500, color: tone.soft }}>{card.sub}</div> : null}
  </>
);

/** Oferta: risca o preço antigo, conta até o novo e solta as vantagens. */
const OfferBody: React.FC<BodyProps> = ({ card, tone, frame, fps }) => {
  const [old, ...perks] = card.items;
  const turn = Math.round(0.6 * fps);
  const cross = grow(frame, fps, turn, 0.35);
  const p = grow(frame, fps, turn + 4, 0.9);
  const price = (n: number) => `${card.prefix}${formatNumber(n, card.decimals)}`;
  return (
    <>
      <Heading card={card} tone={tone} />
      {old ? (
        <div style={{ position: 'relative', display: 'inline-block', marginTop: 30, fontSize: 46, fontWeight: 500, color: tone.soft }}>
          {old.label} {price(old.value)}
          <div style={{ position: 'absolute', left: -6, top: '50%', width: `calc(${cross} * (100% + 12px))`, height: 6, borderRadius: 3, background: tone.down, transform: 'rotate(-3deg)' }} />
        </div>
      ) : null}
      <div style={{ whiteSpace: 'nowrap', lineHeight: 1.15, ...tone.figure, fontSize: 148, fontVariantNumeric: 'tabular-nums', transformOrigin: '0 50%', transform: `scale(${1 + 0.05 * Math.exp(-Math.pow((frame - turn - 0.9 * fps) / 3, 2))})` }}>
        {price((old?.value ?? 0) + (card.value - (old?.value ?? 0)) * p)}
        <span style={{ fontSize: 48, letterSpacing: 0 }}>{card.suffix}</span>
      </div>
      <div style={{ display: 'grid', gap: 16, marginTop: 24 }}>
        {perks.slice(0, 3).map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 18, alignItems: 'center', fontSize: 40, fontWeight: 500, opacity: grow(frame, fps, turn + 12 + i * 5, 0.35) }}>
            <svg width={40} height={40} viewBox="0 0 40 40"><path d="M8 21l8 8 17-18" fill="none" stroke={tone.up} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></svg>
            {item.label}
          </div>
        ))}
      </div>
    </>
  );
};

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
    case 'conversa':
      return <ChatBody {...props} />;
    case 'colunas':
      return <ColumnsBody {...props} />;
    case 'comparar':
      return <CompareBody {...props} />;
    case 'depoimento':
      return <ReviewBody {...props} />;
    case 'oferta':
      return <OfferBody {...props} />;
    case 'chave':
      return <RowBody {...props} right={<Toggle p={enter(frame, fps, tapFrame, 'snappy')} tone={tone} />} />;
    case 'aviso':
      return (
        <RowBody
          {...props}
          right={
            card.value ? (
              <div style={{ fontSize: 46, fontWeight: 700, color: tone.up, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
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

/** Frase em que cada palavra nasce do desfoque, uma depois da outra. *Assim* ganha o destaque do acabamento. */
export const FocusText: React.FC<{ text: string; frame: number; tone: Tone }> = ({ text, frame, tone }) => (
  <div style={{ lineHeight: 1.08, color: tone.headlineInk, textAlign: 'center', ...tone.headline }}>
    {parseEmphasis(text).map(({ word, strong }, i) => {
      const p = interpolate(frame, [i * 3, i * 3 + 12], [0, 1], { ...clamp01, easing: ease.out });
      return (
        <React.Fragment key={i}>
          <span style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 0.25}em)`, filter: p < 1 ? `blur(${(1 - p) * 0.22 * tone.headline.fontSize}px)` : undefined, ...(strong ? tone.emphasis : null) }}>{word}</span>{' '}
        </React.Fragment>
      );
    })}
  </div>
);
