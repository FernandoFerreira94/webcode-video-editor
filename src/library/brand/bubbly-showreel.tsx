import React from 'react';
import { AbsoluteFill, Easing, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import type { BaseMotionProps } from '../core/style-context';
import { fitText } from '../ad/base';
import { fontFamily } from '../type/fonts';
import { BOLHA_RATIO, Bolha } from './Bolha';
import { SoapBubble } from './bubbles';
import { BUBBLY as C } from './colors';

/**
 * Estilo "showreel" da Bubbly: tela cheia, corte seco e tudo na batida de 128 BPM.
 * Nada aqui some aos poucos no fim: o corte seco é o estilo. Cada item ocupa a tela inteira.
 */
export const BEAT = 60 / 128;
const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Progresso 0 a 1 a partir da batida `from`, durante `length` batidas. */
const seg = (beat: number, from: number, length: number) => clamp((beat - from) / length);
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const inOutExpo = Easing.inOut(Easing.exp);
const outCubic = Easing.out(Easing.cubic);
const backOut = Easing.out(Easing.back(1.4));
const hump = (p: number) => Math.sin(Math.PI * p);

const useBeat = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps / BEAT;
};

/** Duas pranchetas: deitada (1920x1080) e em pé (1080x1350, a área livre de botões num Reel). */
const useStage = () => {
  const { width, height } = useVideoConfig();
  const wide = width >= height * 1.2;
  const [W, H] = wide ? [1920, 1080] : [1080, 1350];
  return { wide, W, H, k: Math.min(width / W, height / H), width, height };
};

const LIGHT = `radial-gradient(60% 75% at 8% 0%, #E9E2FF, transparent 70%), radial-gradient(60% 75% at 100% 100%, #FFE1EC, transparent 70%), ${C.bg}`;
const LILAC = '#CFC2FF';
const DEEP = '#5535E6';

const Glow: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div style={{ position: 'absolute', left: '-10%', right: '-10%', bottom: '-57%', height: '93%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(109,74,255,.5), rgba(142,115,255,.2) 55%, transparent)', opacity }} />
);

/** Fundo na tela toda (`behind`, em pixels do vídeo) e conteúdo na prancheta, centralizado e reduzido para caber. */
const Frame: React.FC<{ background?: string; behind?: React.ReactNode; children?: React.ReactNode }> = ({ background = LIGHT, behind, children }) => {
  const { W, H, k } = useStage();
  return (
    <AbsoluteFill style={{ background, overflow: 'hidden', fontFamily: BODY, color: C.ink }}>
      {behind}
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, transform: `scale(${k})` }}>{children}</div>
    </AbsoluteFill>
  );
};

/** Texto que sobe de dentro de uma máscara. */
const Rise: React.FC<{ p: number; size: number; color?: string; brand?: boolean; children: React.ReactNode }> = ({ p, size, color = C.ink, brand = false, children }) => (
  <span style={{ display: 'block', overflow: 'hidden', padding: '.04em .06em .16em', margin: '0 -.06em -.06em', fontSize: size, color }}>
    <span
      style={{
        display: 'inline-block',
        whiteSpace: 'nowrap',
        lineHeight: 1.12,
        transform: `translateY(${(1 - outExpo(p)) * 115}%)`,
        ...(brand
          ? { fontFamily: BRAND, fontWeight: 900, letterSpacing: '-.04em' }
          : { fontWeight: 700, letterSpacing: '-.035em', WebkitTextStroke: '.028em currentColor', paintOrder: 'stroke' }),
      }}
    >
      {children}
    </span>
  </span>
);

const small: React.CSSProperties = { fontWeight: 700, fontSize: 28, letterSpacing: '.16em', textTransform: 'uppercase' };
const centered: React.CSSProperties = { left: 0, right: 0, textAlign: 'center' };
const middle: React.CSSProperties = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' };
const isBrand = (text: string) => text.trim().toLowerCase() === 'bubbly';
const giant = (text: string, width: number, max = 440) => fitText(text, width * 0.92, max, 0.68);

const Eyebrow: React.FC<{ children: string }> = ({ children }) => {
  const { wide } = useStage();
  return <div style={{ position: 'absolute', ...(wide ? { left: 130, top: 150 } : { ...centered, top: 30 }), ...small, fontSize: 26, color: DEEP }}>{children}</div>;
};

const Phone: React.FC<{ width: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ width, style, children }) => (
  <div style={{ position: 'absolute', width, height: width * 2.1, borderRadius: width * 0.13, overflow: 'hidden', background: '#fff', border: `${width * 0.021}px solid #fff`, boxSizing: 'border-box', boxShadow: `0 50px 110px rgba(40,24,110,.3), 0 0 0 2px ${C.line}`, ...style }}>
    {children}
  </div>
);
const Shot: React.FC<{ src: string }> = ({ src }) => (
  <Img src={/^https?:/.test(src) ? src : staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
);

/* ------------------------------------------------------------- carregando */

/** [batidas antes do fim, duração]: espaçados no começo, um por batida e, no fim, dois por batida. */
const FLASHES = [
  [31.75, 0.5], [31.25, 0.55], [27.7, 1], [24, 0.3], [23.5, 0.55], [19.7, 0.55], [19, 0.35], [16, 0.25], [14, 0.25],
  [13, 0.22], [12, 0.22], [11, 0.22], [10, 0.22], [9, 0.22], [8, 0.22], [7.5, 0.2], [7, 0.22], [6.5, 0.24], [6, 0.22], [5.5, 0.24],
  [5, 0.24], [4.5, 0.24], [4, 0.2], [3.7, 0.2], [3.45, 0.25], [3, 0.2], [2.7, 0.2],
];
/** No fim fica parada em 99%: olha, pisca, pula e chega a 100%. */
const HOLD = 2.5;
const FLASH_COLORS = [[LILAC, C.ink], [C.primary, '#fff'], [C.pink, C.ink], [C.bg, C.ink], [C.ink, LILAC]];

export const bubblyShowLoadingSchema = z.object({
  words: z
    .array(z.string())
    .min(1)
    .default(['AGENDA', 'bolha', 'PIX', 'LEMBRETE', 'CLIENTES', 'bubbly', 'SINAL', 'VAGAS', 'IA', 'PACOTES'])
    .describe('Cada item é um flash: uma palavra, "bolha" (a mascote), "bubbly" (o nome) ou o arquivo de uma imagem, que aparece no celular'),
  flashes: z.enum(['rapidas', 'suaves']).default('rapidas').describe('Suaves = no máximo uma por batida. As rápidas podem incomodar quem tem sensibilidade à luz'),
  label: z.string().default('carregando'),
});

const FlashView: React.FC<{ item: string; index: number; p: number }> = ({ item, index, p }) => {
  const { W, H } = useStage();
  const [background, ink] = FLASH_COLORS[index % FLASH_COLORS.length];
  const key = item.toLowerCase();
  const phone = Math.min(W * 0.5, H * 0.5);
  return (
    <Frame background={background}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${lerp(1.07, 1, outCubic(p))})` }}>
        {/\.(png|jpe?g|webp|svg)$/.test(key) ? (
          <Phone width={phone} style={{ left: (W - phone) / 2, top: H * 0.06 }}>
            <Shot src={item} />
          </Phone>
        ) : (
          <div style={middle}>
            {key === 'bolha' ? <Bolha size={Math.min(W * 0.75, 800)} mood="feliz" /> : <Rise p={1} size={giant(item, W, 500)} color={ink} brand={isBrand(item)}>{item}</Rise>}
          </div>
        )}
      </div>
    </Frame>
  );
};

export const BubblyShowLoading: React.FC<z.infer<typeof bubblyShowLoadingSchema> & BaseMotionProps> = ({ words, flashes, label, durationInFrames }) => {
  const beat = useBeat();
  const { fps } = useVideoConfig();
  const { W, H, k, width, height, wide } = useStage();
  const total = durationInFrames / fps / BEAT;
  // Os flashes são contados do fim: num trecho curto fica só a parte acelerada, que leva à virada.
  const list = words.map((w) => w.trim()).filter(Boolean);
  const shown = FLASHES.filter(([before]) => total - before > 0.5 && (flashes === 'rapidas' || Number.isInteger(before))).map(([before, length]) => ({ at: total - before, length }));
  const current = shown.findIndex((f) => beat >= f.at && beat < f.at + f.length);
  if (current >= 0 && list.length) {
    return <FlashView item={list[current % list.length]} index={current} p={(beat - shown[current].at) / shown[current].length} />;
  }

  const end = Math.max(0.1, total - HOLD);
  const p = clamp(beat / end);
  const walking = beat < end;
  const after = beat - end;
  const X0 = wide ? 130 : 70;
  const size = wide ? 250 : 270;
  const x = lerp(X0 + size * (wide ? 1.44 : 0.7), W - (wide ? 260 : 190), p);
  const Y = H * 0.64;
  let up = walking ? Math.abs(Math.sin(Math.PI * beat)) * 62 : 0;
  let squash = walking ? (1 - up / 62) ** 5 * 0.13 : 0;
  if (after > 1.4) {
    squash = after < 1.55 ? seg(after, 1.4, 0.15) * 0.2 : 0;
    up = hump(seg(after, 1.55, 0.85)) * 150;
  }
  const blink = after > 0.65 && after < 0.85;
  const mood = after >= 1.5 || blink ? 'feliz' : after >= 0.85 ? 'surpresa' : 'normal';
  const dots = seg(p, 0.5, 0.4);
  const cols = Math.ceil(width / (60 * k));
  const rows = Math.ceil(height / (60 * k));
  return (
    <Frame
      behind={
        <>
          <Glow opacity={(0.12 + 0.88 * seg(p, 0.35, 0.6)) * (walking ? 1 : 1 - 0.6 * clamp(after))} />
          {dots > 0 ? (
            <svg width={width} height={height} style={{ position: 'absolute' }} fill={C.violet}>
              {Array.from({ length: cols * rows }, (_, n) => {
                const cx = (30 + (n % cols) * 60) * k;
                const cy = (30 + Math.floor(n / cols) * 60) * k;
                // A onda sai de onde a Bolha está.
                const far = Math.hypot(cx - (width - W * k) / 2 - x * k, cy - height * 0.52) / (900 * k);
                const wave = 0.5 + 0.5 * Math.sin(far * 9 - beat * Math.PI);
                return <circle key={n} cx={cx} cy={cy} r={(2 + 3.4 * wave * dots) * k} opacity={dots * (0.2 + 0.6 * wave * clamp(1.2 - far))} />;
              })}
            </svg>
          ) : null}
        </>
      }
    >
      <div style={{ position: 'absolute', left: X0, top: Y, width: W - 2 * X0, height: 8, borderRadius: 9, background: '#E6DEFF' }} />
      <div style={{ position: 'absolute', left: X0, top: Y, width: x - X0, height: 8, borderRadius: 9, background: `linear-gradient(90deg, ${C.violet}, ${C.primary} 70%, ${C.pink})` }} />
      <div style={{ position: 'absolute', left: X0, top: wide ? Y + 28 : H * 0.12, fontFamily: BRAND, fontWeight: 900, fontSize: wide ? 46 : 74, letterSpacing: '-.04em', color: C.primary }}>bubbly</div>
      <div style={{ position: 'absolute', left: x - 200, top: Y + 34, width: 400, textAlign: 'center' }}>
        <div style={{ ...small, fontSize: 20, color: C.muted }}>{label}</div>
        <div style={{ fontWeight: 700, fontSize: wide ? 64 : 84, fontVariantNumeric: 'tabular-nums' }}>{after >= 1.7 ? 100 : Math.floor(p * 99)}%</div>
      </div>
      <div style={{ position: 'absolute', left: x - size * 0.38, top: Y - 12, width: size * 0.76, height: 22, borderRadius: '50%', background: 'rgba(85,53,230,.28)', filter: 'blur(8px)', transform: `scale(${1 - up / 240})` }} />
      <div style={{ position: 'absolute', left: x - size / 2, top: Y - size * BOLHA_RATIO + 10 - up, transformOrigin: '50% 100%', transform: `scale(${1 + squash * 0.7}, ${1 - squash})` }}>
        <Bolha size={size} mood={mood} wobble={0.6} />
      </div>
    </Frame>
  );
};

/* ---------------------------------------------------------------- palavras */

export const bubblyShowWordsSchema = z.object({
  items: z
    .array(z.object({ text: z.string(), sub: z.string().default('') }))
    .min(1)
    .describe('Uma palavra por tela, dividindo o tempo por igual. Verbo curto com ponto final funciona melhor. "bubbly" sai com a letra da marca'),
  background: z.enum(['auto', 'roxo', 'claro', 'lilas', 'rosa', 'verde']).default('auto').describe('Automático troca a cor a cada palavra. Verde só para confirmado ou pago'),
});
const WORD_COLORS = { roxo: [C.primary, '#fff'], claro: [LIGHT, C.primary], lilas: [LILAC, C.ink], rosa: [C.pink, C.ink], verde: ['#5FDD94', C.ink] } as const;
const WORD_ORDER = ['roxo', 'claro', 'lilas', 'rosa'] as const;

/** Uma palavra gigante. `beat` conta a partir do corte; já no primeiro quadro a letra está subindo. */
const GiantWord: React.FC<{ text: string; sub?: string; color: keyof typeof WORD_COLORS; beat: number; length: number }> = ({ text, sub, color, beat, length }) => {
  const { W, H } = useStage();
  const [background, ink] = WORD_COLORS[color];
  const brand = isBrand(text);
  return (
    <Frame background={background}>
      <div style={{ ...middle, transform: `scale(${lerp(1, 1.035, clamp(beat / length))})` }}>
        <Rise p={seg(beat, -0.12, 0.6)} size={giant(text, W)} color={ink} brand={brand}>{text}</Rise>
        {sub ? <div style={{ ...small, fontSize: fitText(sub, W * 0.9, 34, 0.86), whiteSpace: 'nowrap', color: ink, marginTop: 14, opacity: seg(beat, 0.3, 0.2) }}>{sub}</div> : null}
      </div>
      {/* Só quando o nome fica tempo bastante para as bolhas atravessarem a tela. */}
      {brand && length >= 1.5
        ? [[430, 0.2, 0, 1], [210, 0.6, 0.16, 1.15], [130, 0.14, 0.3, 1.3]].map(([d, y, late, v]) => {
            const q = seg(beat, 0.35 + late, (length * 0.65) / v);
            return <SoapBubble key={d} size={d} spin={q * 160} style={{ position: 'absolute', left: lerp(-W * 0.5, W * 1.2, q), top: H * y - 70 * hump(q) }} />;
          })
        : null}
    </Frame>
  );
};

export const BubblyShowWords: React.FC<z.infer<typeof bubblyShowWordsSchema> & BaseMotionProps> = ({ items, background, durationInFrames }) => {
  const beat = useBeat();
  const { fps } = useVideoConfig();
  const length = durationInFrames / fps / BEAT / items.length;
  const i = Math.min(items.length - 1, Math.floor(beat / length + 1e-6));
  return <GiantWord {...items[i]} color={background === 'auto' ? WORD_ORDER[i % WORD_ORDER.length] : background} beat={beat - i * length} length={length} />;
};

/* --------------------------------------------------- grade que vira a Bolha */

const ROWS = 18;
const BODY_CIRCLES = [[158.4, 274.4, 81.6], [321.6, 281.2, 74.8], [240, 206.4, 102], [240, 308.4, 81.6]];

/** A silhueta da Bolha em faixas horizontais, com os olhos vazados, em volta do ponto (0, 0). */
const STRIPES = Array.from({ length: ROWS }, (_, j) => {
  const y = 110 + (j + 0.5) * (282 / ROWS);
  const spans = BODY_CIRCLES.map(([cx, cy, r]) => [cx, r * r - (y - cy) ** 2]).filter(([, d]) => d > 0);
  const shift = (j % 2 ? 1 : -1) * 3;
  let parts = [[Math.min(...spans.map(([cx, d]) => cx - Math.sqrt(d))) + shift, Math.max(...spans.map(([cx, d]) => cx + Math.sqrt(d))) + shift]];
  for (const eye of [202, 278]) {
    const d = 1 - ((y - 252) / 25) ** 2;
    if (d <= 0) continue;
    const h = 12 * Math.sqrt(d);
    parts = parts.flatMap(([a, b]) => (eye - h > a && eye + h < b ? [[a, eye - h], [eye + h, b]] : [[a, b]]));
  }
  return { y: y - 251, h: (282 / ROWS) * 0.62, parts: parts.map(([a, b]) => [a - 240, b - 240]), total: parts.reduce((s, [a, b]) => s + b - a, 0) };
});

/** Ponto da faixa a uma fração `at` (0 a 1) do seu comprimento, pulando os olhos. */
const pointOn = (row: (typeof STRIPES)[number], at: number) => {
  let left = at * row.total;
  for (const [a, b] of row.parts) {
    if (left <= b - a) return a + left;
    left -= b - a;
  }
  return row.parts[row.parts.length - 1][1];
};

export const bubblyShowGridSchema = z.object({});

export const BubblyShowGrid: React.FC<BaseMotionProps> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { k, wide, width, height } = useStage();
  // Quatro tempos (círculos, quadrados, losangos, Bolha), seja qual for a duração.
  const beat = (frame / durationInFrames) * 4;
  const shape = Math.min(2, Math.floor(beat + 1e-6));
  const kick = Math.exp(-(beat % 1) * 7);
  const esc = (wide ? 2.1 : 2.5) * k;
  const COLS = wide ? 30 : 18;
  const palette = [C.primary, C.violet, LILAC, C.pink, C.ink];
  const cells = STRIPES.flatMap((row, j) =>
    Array.from({ length: COLS }, (_, n) => {
      const at = (n + 0.5) / COLS;
      const wave = 0.5 + 0.5 * Math.sin(n * 0.55 + j * 0.8 - beat * 4.2);
      const s = (8 + 18 * wave) * (1 + 0.35 * kick) * k;
      const q = inOutExpo(seg(beat, 2.88 + (n / COLS) * 0.22 + (j % 3) * 0.04, 0.52));
      const w = lerp(s, (row.total / COLS) * esc + 1, q) + hump(q) * 46 * k;
      const h = lerp(s, row.h * esc, q) * (1 - 0.35 * hump(q));
      const x = lerp(at * width, width / 2 + pointOn(row, at) * esc, q);
      const y = lerp(((j + 0.5) / ROWS) * height, height / 2 + row.y * esc, q);
      return (
        <rect
          key={`${j}-${n}`}
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={shape === 0 ? Math.min(w, h) / 2 : 0}
          fill={q > 0.75 ? C.primary : palette[(n * 7 + j * 11 + shape * 3) % 5]}
          transform={`translate(${x} ${y}) rotate(${shape === 2 ? 45 * (1 - clamp(q * 3)) : 0})`}
        />
      );
    }),
  );
  return <Frame behind={<svg width={width} height={height} style={{ position: 'absolute' }}>{cells}</svg>} />;
};

/* ----------------------------------------------------- celular com o clique */

export const bubblyShowPhoneSchema = z.object({
  label: z.string().default('01 · recebimento'),
  title: z.string().default('Sinal no Pix').describe('A ação, antes do clique'),
  sub: z.string().default('a cliente paga pelo link'),
  result: z.string().default('Pago.').describe('O resultado em uma palavra, depois do clique'),
  resultSub: z.string().default('horário garantido'),
  src: z.string().default('').describe('Tela do celular antes do clique; vazio = tela de pagamento desenhada'),
  resultSrc: z.string().default('').describe('Tela do celular depois do clique; vazio = tela de pago desenhada'),
  x: z.number().min(0).max(1).default(0.5).describe('Onde o cursor clica na tela do celular (0 = esquerda, 1 = direita)'),
  y: z.number().min(0).max(1).default(0.66).describe('Onde o cursor clica na tela do celular (0 = topo, 1 = base)'),
});

/** Tela do link de pagamento, desenhada em 450x945 e reduzida para caber. Valores fictícios. */
const PayScreen: React.FC<{ width: number; paid?: boolean }> = ({ width, paid = false }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: 450, height: 968, boxSizing: 'border-box', padding: '84px 34px', textAlign: 'center', background: LIGHT, transform: `scale(${(width * 0.958) / 450})`, transformOrigin: '0 0' }}>
    <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 44, letterSpacing: '-.04em', color: C.primary }}>bubbly</div>
    <div style={{ marginTop: 40, height: 620, borderRadius: 44, background: '#fff', border: `2px solid ${C.line}`, boxShadow: '0 20px 50px rgba(40,24,110,.12)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      {paid ? (
        <svg width={130} height={130} viewBox="0 0 64 64">
          <circle cx={32} cy={32} r={30} fill="#22B573" />
          <path d="M18 33L28 43L47 22" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <div style={{ width: 130, height: 130, borderRadius: 44, background: C.soft, color: C.primary, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 50 }}>Pix</div>
      )}
      <div style={{ fontWeight: 700, fontSize: 30, color: C.muted }}>{paid ? 'Pagamento recebido' : 'Sinal do horário'}</div>
      <div style={{ fontWeight: 700, fontSize: 66, letterSpacing: '-.03em' }}>R$ 30,00</div>
      <div style={{ width: 330, padding: '24px 0', borderRadius: 99, background: paid ? C.okBg : C.primary, color: paid ? C.ok : '#fff', fontWeight: 700, fontSize: 32 }}>{paid ? 'Horário garantido' : 'Pagar com Pix'}</div>
    </div>
  </div>
);

export const BubblyShowPhone: React.FC<z.infer<typeof bubblyShowPhoneSchema> & BaseMotionProps> = ({ label, title, sub, result, resultSub, src, resultSrc, x, y }) => {
  const beat = useBeat();
  const { wide, W } = useStage();
  const done = beat >= 2.25;
  const e = outExpo(seg(beat, 0, 1));
  const click = hump(seg(beat, 1.85, 0.35));
  const swap = seg(beat, 2.25, 0.25);
  const pulse = seg(beat, 1.95, 0.5);
  const move = inOutExpo(seg(beat, 0.7, 1.2));
  const phone = wide ? 470 : 440;
  const pos = wide ? { left: 1150, top: 46 } : { left: (W - phone) / 2, top: 400 };
  const text = done ? result : title;
  return (
    <Frame behind={<Glow opacity={0.75} />}>
      <Eyebrow>{label}</Eyebrow>
      <div style={{ position: 'absolute', ...(wide ? { left: 130, top: 340 } : { ...centered, top: 90 }) }}>
        <Rise p={seg(beat, done ? 2.2 : -0.05, 0.7)} size={fitText(text, wide ? 960 : 940, wide ? 250 : 190, 0.62)} color={done ? '#15803D' : C.ink}>{text}</Rise>
        <div style={{ ...small, color: C.muted, marginTop: 10, opacity: done ? seg(beat, 2.7, 0.3) : seg(beat, 0.5, 0.3) }}>{done ? resultSub : sub}</div>
      </div>
      <div style={{ position: 'absolute', ...pos, width: phone, height: phone * 2.1, perspective: 1800 }}>
        <Phone width={phone} style={{ transform: `translateY(${(1 - e) * 500}px) rotateY(${(wide ? -24 : -12) + 8 * seg(beat, 0, 4)}deg) rotateX(4deg) scale(${1 - 0.03 * click})` }}>
          {src ? <Shot src={src} /> : <PayScreen width={phone} />}
          {swap > 0 ? (
            <div style={{ position: 'absolute', inset: 0, opacity: swap, transform: `scale(${lerp(1.08, 1, outCubic(swap))})` }}>{resultSrc ? <Shot src={resultSrc} /> : <PayScreen width={phone} paid />}</div>
          ) : null}
          {/* Anel e cursor moram dentro do celular: acompanham a inclinação e caem sempre no botão. */}
          {pulse > 0 && pulse < 1 ? (
            <div style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: 120, height: 120, margin: -60, boxSizing: 'border-box', borderRadius: '50%', border: `8px solid ${C.primary}`, opacity: 1 - pulse, transform: `scale(${lerp(0.6, 1.8, pulse)})` }} />
          ) : null}
          <svg
            width={66}
            height={78}
            viewBox="0 0 22 26"
            style={{ position: 'absolute', left: `${lerp(0.95, x, move) * 100}%`, top: `${lerp(0.98, y, move) * 100}%`, opacity: seg(beat, 0.6, 0.2) * (1 - seg(beat, 2.3, 0.2)), transform: `scale(${1 - 0.2 * click})`, transformOrigin: '0 0' }}
          >
            <path d="M2 2l17 11-8 1.5L7 23z" fill={C.ink} stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
          </svg>
        </Phone>
      </div>
    </Frame>
  );
};

/* -------------------------------------------------------- rota de respostas */

export const bubblyShowRouteSchema = z.object({
  label: z.string().default('02 · lembrete no WhatsApp'),
  items: z
    .array(z.object({ name: z.string(), message: z.string() }))
    .min(1)
    .max(3)
    .describe('Até três respostas, uma por batida. As duas primeiras não deram certo e a terceira dá. Use nomes fictícios'),
  result: z.string().default('CONFIRMADO.').describe('Palavra que enche a tela verde no fim; vazio = sem ela'),
});
const ROUTE_COLORS = [['#B4235A', '#FFE1EC'], ['#8A5A00', '#FFF1CF'], ['#0B6B3F', '#D9F7E5']];

export const BubblyShowRoute: React.FC<z.infer<typeof bubblyShowRouteSchema> & BaseMotionProps> = ({ label, items, result }) => {
  const beat = useBeat();
  const { wide, W, H } = useStage();
  if (result && beat >= 3) return <GiantWord text={result} color="verde" beat={beat - 3} length={1} />;
  const dim = 1 - 0.6 * seg(beat, 2.5, 0.25);
  const [bx, by] = wide ? [500, 540] : [540, 330];
  const nodes = wide ? [[1130, 270], [1290, 540], [1130, 810]] : [[260, 720], [260, 930], [260, 1140]];
  return (
    <Frame>
      <Eyebrow>{label}</Eyebrow>
      <svg width={W} height={H} style={{ position: 'absolute' }} fill="none" strokeWidth={6} strokeLinecap="round">
        {items.map((_, i) => {
          const [x, y] = nodes[i];
          const q = outCubic(seg(beat, 0.45 + i * 0.75, 0.5));
          if (!q) return null;
          // Em pé as respostas ficam numa coluna: a linha desce por um trilho à esquerda e entra em cada uma.
          const rail = 60 + i * 34;
          const d = wide
            ? `M690 ${540 + (y - 540) * 0.28}L${lerp(690, x - 100, q)} ${lerp(540 + (y - 540) * 0.28, y - (y - 540) * 0.12, q)}`
            : `M350 ${270 + i * 50}H${rail}V${y}H${x - 100}`;
          return wide ? (
            <path key={i} d={d} stroke={ROUTE_COLORS[i][0]} strokeDasharray="4 18" strokeDashoffset={-beat * 40} opacity={i < 2 ? dim : 1} />
          ) : (
            <path key={i} d={d} stroke={ROUTE_COLORS[i][0]} strokeDasharray="4 18" strokeDashoffset={-beat * 40} opacity={i < 2 ? dim : 1} style={{ clipPath: `inset(0 0 ${(1 - q) * 100}% 0)` }} />
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: bx - 170, top: by - 170, width: 340, height: 340, borderRadius: 90, boxSizing: 'border-box', background: 'linear-gradient(160deg, #fff, #E9E2FF)', border: `4px solid ${LILAC}`, boxShadow: '0 40px 90px rgba(85,53,230,.28)', display: 'grid', placeItems: 'center', transform: `scale(${backOut(seg(beat, 0, 0.7))})` }}>
        <Bolha size={240} mood="feliz" />
      </div>
      {items.map((item, i) => {
        const [x, y] = nodes[i];
        const [ink, soft] = ROUTE_COLORS[i];
        const at = 1 + i * 0.75;
        const hit = seg(beat, at, 0.35);
        const pulse = seg(beat, at, 0.7);
        const opacity = i < 2 ? dim : 1;
        const text = `${item.name} · ${item.message}`;
        const disc: React.CSSProperties = { position: 'absolute', left: x - 82, top: y - 82, width: 164, height: 164, boxSizing: 'border-box', borderRadius: '50%' };
        return (
          <React.Fragment key={i}>
            <div style={{ ...disc, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 76, background: hit ? soft : '#fff', color: hit ? ink : C.ink, border: `5px solid ${hit ? ink : LILAC}`, boxShadow: '0 20px 50px rgba(40,24,110,.16)', opacity, transform: `scale(${backOut(seg(beat, 0.15 + i * 0.12, 0.5))})` }}>
              {item.name.slice(0, 1).toUpperCase()}
            </div>
            {pulse > 0 && pulse < 1 ? <div style={{ ...disc, border: `6px solid ${ink}`, opacity: 1 - pulse, transform: `scale(${lerp(0.6, 1.8, pulse)})` }} /> : null}
            <div style={{ position: 'absolute', left: x + 115, top: y, padding: '14px 30px', borderRadius: 99, border: `2px solid ${ink}33`, background: soft, color: ink, fontWeight: 700, fontSize: fitText(text, wide ? 420 : 560, wide ? 38 : 44, 0.58), whiteSpace: 'nowrap', opacity: hit * opacity, transform: `translate(${(1 - outExpo(hit)) * -40}px, -50%)` }}>{text}</div>
          </React.Fragment>
        );
      })}
    </Frame>
  );
};

/* ------------------------------------------------------------ painel em 3D */

export const bubblyShowPanelSchema = z.object({
  title: z.string().default('Hoje no salão'),
  items: z
    .array(z.object({ title: z.string(), prefix: z.string().default(''), value: z.number() }))
    .min(1)
    .max(3)
    .describe('Até 3 números que contam. São de exemplo: não apresente como resultado real'),
});
const WEEK = [['seg', 0.35], ['ter', 0.52], ['qua', 0.44], ['qui', 0.68], ['sex', 0.58], ['sáb', 0.83], ['dom', 1]] as const;

export const BubblyShowPanel: React.FC<z.infer<typeof bubblyShowPanelSchema> & BaseMotionProps> = ({ title, items, durationInFrames }) => {
  const beat = useBeat();
  const { fps } = useVideoConfig();
  const { wide, W, H } = useStage();
  const total = durationInFrames / fps / BEAT;
  const e = outExpo(seg(beat, 0, 0.9));
  const pan = inOutExpo(seg(beat, total * 0.125, total * 0.8)) * 0.55 + clamp(beat / total) * 0.45;
  const count = outExpo(seg(beat, 0.1, 1.7));
  const scale = wide ? lerp(0.95, 1.2, pan) : lerp(0.95, 1.1, pan);
  const px = wide ? lerp(120, -130, pan) : lerp(30, -560, pan);
  const py = wide ? lerp(90, -40, pan) : lerp(170, 120, pan);
  /** Contorno que passa por cada quadro do painel, um a cada meia batida. */
  const ring = (i: number) => (
    <div style={{ position: 'absolute', inset: -6, borderRadius: 46, border: `8px solid ${C.primary}`, boxShadow: '0 0 60px rgba(109,74,255,.5)', opacity: hump(seg(beat, total * 0.4 + i * 0.5, 0.55)) }} />
  );
  const box: React.CSSProperties = { position: 'relative', borderRadius: 40, background: '#fff', border: `3px solid ${C.line}`, boxSizing: 'border-box' };
  const room = 1158 / items.length - 90;
  return (
    <Frame behind={<Glow opacity={0.7} />}>
      <div style={{ position: 'absolute', width: W, height: H, perspective: 2400 }}>
        <div style={{ position: 'absolute', display: 'flex', width: 1500, height: 1000, borderRadius: 56, overflow: 'hidden', background: C.bg, boxShadow: `0 80px 200px rgba(40,24,110,.35), 0 0 0 4px ${C.line}`, transformOrigin: '0 0', transform: `translate(${px}px, ${py + (1 - e) * 420}px) rotateY(${lerp(9, -5, pan)}deg) rotateX(${lerp(7, 2, pan)}deg) scale(${scale})` }}>
          <div style={{ width: 250, padding: '50px 34px', boxSizing: 'border-box', background: '#fff', borderRight: `3px solid ${C.line}` }}>
            <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 50, letterSpacing: '-.04em', color: C.primary, marginBottom: 44 }}>bubbly</div>
            {['Início', 'Agenda', 'Clientes', 'Pacotes', 'Financeiro'].map((m, i) => (
              <div key={m} style={{ padding: '18px 22px', marginBottom: 10, borderRadius: 24, fontWeight: 700, fontSize: 27, background: i ? undefined : C.soft, color: i ? C.muted : DEEP }}>{m}</div>
            ))}
          </div>
          <div style={{ flex: 1, padding: '50px 46px' }}>
            <div style={{ fontWeight: 700, fontSize: 54, letterSpacing: '-.03em', height: 92 }}>{title}</div>
            <div style={{ display: 'flex', gap: 26, height: 220 }}>
              {items.map((item, i) => {
                const money = (v: number) => `${item.prefix}${v.toLocaleString('pt-BR')}`;
                return (
                  <div key={i} style={{ ...box, flex: 1, padding: '36px 32px' }}>
                    <div style={{ fontWeight: 700, fontSize: fitText(item.title, room, 27, 0.6), color: C.muted, whiteSpace: 'nowrap' }}>{item.title}</div>
                    <div style={{ marginTop: 18, fontWeight: 700, fontSize: fitText(money(item.value), room, 66, 0.6), letterSpacing: '-.03em', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{money(Math.round(item.value * count))}</div>
                    {ring(i)}
                  </div>
                );
              })}
            </div>
            <div style={{ ...box, marginTop: 30, height: 540, padding: '50px 46px 40px', display: 'flex', alignItems: 'flex-end', gap: 30 }}>
              {WEEK.map(([day, h], i) => (
                <div key={day} style={{ flex: 1, textAlign: 'center', fontWeight: 700, fontSize: 25, color: C.muted }}>
                  <div style={{ height: 380 * h * outExpo(seg(beat, 0.6 + i * 0.14, 1)), marginBottom: 16, borderRadius: 24, background: i === WEEK.length - 1 ? `linear-gradient(180deg, ${C.pink}, ${C.primary})` : LILAC }} />
                  {day}
                </div>
              ))}
              {ring(items.length)}
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
};

/* --------------------------------------------------------- chaves que ligam */

export const bubblyShowSwitchesSchema = z.object({
  label: z.string().default('03 · IA na sua agenda'),
  text: z.string().default('IA').describe('Palavra gigante, quanto mais curta melhor'),
  caption: z.string().default('A Bubbly, ativa na sua agenda.'),
  items: z
    .array(z.object({ title: z.string(), sub: z.string().default('') }))
    .min(1)
    .max(3)
    .describe('Até 3 chaves; liga uma por batida'),
});

export const BubblyShowSwitches: React.FC<z.infer<typeof bubblyShowSwitchesSchema> & BaseMotionProps> = ({ label, text, caption, items }) => {
  const beat = useBeat();
  const { wide } = useStage();
  const on = (i: number) => outCubic(seg(beat, 1 + i, 0.3));
  const lit = items.reduce((s, _, i) => s + on(i), 0) / items.length;
  const row = wide ? { left: 1010, width: 780, top: 200, step: 230 } : { left: 90, width: 900, top: 655, step: 215 };
  return (
    <Frame behind={<Glow opacity={0.2 + 0.8 * lit} />}>
      <Eyebrow>{label}</Eyebrow>
      <div style={{ position: 'absolute', ...(wide ? { left: 130, top: 250 } : { ...centered, top: 80 }) }}>
        <Rise p={seg(beat, -0.05, 0.7)} size={fitText(text, wide ? 820 : 900, wide ? 460 : 340, 0.74)} color={C.primary}>{text}</Rise>
        <div style={{ fontWeight: 700, fontSize: fitText(caption, 820, 46, 0.56), whiteSpace: 'nowrap', opacity: seg(beat, 0.4, 0.3) }}>{caption}</div>
      </div>
      {items.map((item, i) => {
        const e = outExpo(seg(beat, 0.1 + i * 0.15, 0.8));
        const q = on(i);
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: row.left, width: row.width, top: row.top + i * row.step, height: 196, boxSizing: 'border-box', padding: '0 44px', borderRadius: 40, display: 'flex', alignItems: 'center', gap: 30, background: q ? 'linear-gradient(90deg, #fff, #E9E2FF)' : 'rgba(255,255,255,.85)', border: `3px solid ${q ? C.primary : C.line}`, boxShadow: '0 22px 50px rgba(40,24,110,.12)', opacity: e, transform: `translateY(${(1 - e) * 90}px) scale(${1 + 0.03 * hump(seg(beat, 1 + i, 0.45))})` }}
          >
            <div style={{ flex: 1, whiteSpace: 'nowrap' }}>
              <div style={{ fontWeight: 700, fontSize: fitText(item.title, row.width - 250, 44, 0.58) }}>{item.title}</div>
              {item.sub ? <div style={{ marginTop: 6, fontWeight: 500, fontSize: fitText(item.sub, row.width - 250, 30, 0.56), color: C.muted }}>{item.sub}</div> : null}
            </div>
            <div style={{ position: 'relative', width: 112, height: 64, borderRadius: 40, background: q > 0.5 ? C.primary : '#CFC9E3' }}>
              <div style={{ position: 'absolute', top: 7, left: lerp(7, 55, q), width: 50, height: 50, borderRadius: '50%', background: '#fff', boxShadow: '0 4px 10px rgba(40,24,110,.3)' }} />
            </div>
          </div>
        );
      })}
    </Frame>
  );
};

/* -------------------------------------------------------------- assinatura */

export const bubblyShowEndSchema = z.object({
  text: z.string().default('Seu negócio sob controle.').describe('Frase final, que entra palavra por palavra'),
});

export const BubblyShowEnd: React.FC<z.infer<typeof bubblyShowEndSchema> & BaseMotionProps> = ({ text }) => {
  const beat = useBeat();
  const { wide, W, H } = useStage();
  const esc = wide ? 1.35 : 1.7;
  const cy = wide ? 330 : 420;
  const size = 340 * esc;
  const born = seg(beat, 2, 0.35);
  const grow = seg(beat, 2, 1.6);
  const spring = grow >= 1 ? 1 : 1 - Math.exp(-6 * grow) * Math.cos(grow * 9);
  const breath = beat > 4 ? Math.sin(((beat - 4) * Math.PI) / 2) * -8 : 0;
  return (
    <Frame behind={<Glow opacity={0.8 * seg(beat, 0.5, 3)} />}>
      <svg width={W} height={H} style={{ position: 'absolute' }} fill={C.primary} opacity={1 - born}>
        {STRIPES.flatMap((row, j) => {
          const q = outExpo(seg(beat, 0.1 + j * 0.1, 0.5));
          return row.parts.map(([a, b], i) => <rect key={`${j}-${i}`} x={W / 2 + a * esc} y={cy + (row.y - row.h / 2) * esc} width={(b - a) * esc * q} height={row.h * esc} />);
        })}
      </svg>
      {born > 0 ? (
        <div style={{ position: 'absolute', left: W / 2 - size / 2, top: cy - 156 * esc + breath, opacity: born, transformOrigin: '50% 60%', transform: `scale(${lerp(0.9, 1, spring)})` }}>
          <Bolha size={size} mood="feliz" wobble={0.6} />
        </div>
      ) : null}
      <div style={{ position: 'absolute', ...centered, top: wide ? 540 : 720, fontFamily: BRAND, fontWeight: 900, fontSize: wide ? 230 : 270, lineHeight: 1.15, letterSpacing: '-.04em', color: C.primary }}>
        {[...'bubbly'].map((ch, i) => {
          const q = seg(beat, 2 + i * 0.13, 0.4);
          return <span key={i} style={{ display: 'inline-block', opacity: clamp(q * 3), transform: `translateY(${(1 - backOut(q)) * 70}px)` }}>{ch}</span>;
        })}
      </div>
      <div style={{ position: 'absolute', ...centered, top: wide ? 830 : 1060, fontWeight: 700, fontSize: fitText(text, W * 0.88, 66, 0.58), whiteSpace: 'nowrap' }}>
        {text.split(/\s+/).filter(Boolean).map((w, i) => {
          const q = seg(beat, 3 + i * 0.33, 0.45);
          return <span key={i} style={{ display: 'inline-block', margin: '0 .14em', opacity: q, transform: `translateY(${(1 - outCubic(q)) * 26}px)` }}>{w}</span>;
        })}
      </div>
    </Frame>
  );
};
