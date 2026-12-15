import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { draw, fitText } from '../ad/base';
import { clamp01, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { fontFamily } from '../type/fonts';
import { FILM, glass } from './bubbly';
import { BUBBLY as C } from './colors';

/**
 * Itens de apresentação da Bubbly: as dores em blocos, o cartão do app que se preenche com a fala e a trilha
 * de etapas. Todos cabem na metade de cima, sobre um cenário com o vídeo em `metade`.
 */

const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');

/** Meio da área livre acima do vídeo em `metade`, descontada a faixa de cima do Instagram. */
const ABOVE = 0.248;

const ICONS = {
  relogio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  mensagem: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  pix: 'M12 3l9 9-9 9-9-9zM8.5 12L12 8.5l3.5 3.5-3.5 3.5z',
  dinheiro: 'M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M16 13.5h.01',
  agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  aviso: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  lista: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  retorno: 'M4 12a8 8 0 1 1 2.5 5.8M4 20v-5h5',
} as const;
const iconNames = Object.keys(ICONS) as [keyof typeof ICONS, ...(keyof typeof ICONS)[]];
const iconField = z.enum(iconNames);

const Icon: React.FC<{ name: keyof typeof ICONS; size: number }> = ({ name, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d={ICONS[name]} />
  </svg>
);

const Check: React.FC<{ size: number; p: number }> = ({ size, p }) => (
  <span style={{ width: size, height: size, borderRadius: size, background: C.ok, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0, transform: `scale(${p})` }}>
    <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, p)} />
    </svg>
  </span>
);

/* ----------------------------------------------------------------- dores */

export const bubblyPainsSchema = z.object({
  items: z
    .array(z.object({ icon: iconField.default('relogio'), title: z.string(), at: z.number().min(0).default(0) }))
    .min(2)
    .max(4)
    .describe('Problemas do dia a dia, até 3 palavras cada. `at` = segundo em que o bloco cai'),
});

/** Blocos que caem um a um e se empilham; o que acabou de cair fica em rosa e os outros esperam ao lado. */
export const BubblyPains: React.FC<z.infer<typeof bubblyPainsSchema> & BaseMotionProps> = ({ items, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 7);
  const last = items.reduce((k, it, i) => (frame >= it.at * fps ? i : k), 0);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, fontFamily: BODY }}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: height * ABOVE, transform: `translateY(-50%) scale(${1 - out * 0.06})`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {items.map((it, i) => {
          const p = enter(frame, fps, it.at * fps, 'bouncy');
          const on = i === last;
          // Tremida curta quando o bloco bate no lugar.
          const since = frame - it.at * fps;
          const hit = since > 4 && since < 18 ? Math.sin(since * 1.9) * (1 - since / 18) * 3 : 0;
          return (
            <div
              key={i}
              style={{
                ...glass,
                height: 248,
                boxSizing: 'border-box',
                borderRadius: 48,
                padding: '30px 32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: C.ink,
                opacity: Math.min(1, p * 2),
                transform: `translateY(${(1 - p) * -260}px) rotate(${hit + (1 - p) * (i % 2 ? 9 : -9)}deg) scale(${on ? 1 : 0.95})`,
              }}
            >
              <span style={{ width: 98, height: 98, borderRadius: 30, display: 'grid', placeItems: 'center', color: on ? '#fff' : '#5535E6', background: on ? `linear-gradient(150deg, ${C.pink}, ${C.rose})` : C.soft }}>
                <Icon name={it.icon} size={60} />
              </span>
              <span style={{ fontWeight: 700, fontSize: fitText(it.title, 400, 48, 0.56), whiteSpace: 'nowrap' }}>{it.title}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- cartão */

export const bubblyCardSchema = z.object({
  icon: iconField.default('mensagem'),
  title: z.string().default('Mensagem enviada').describe('Nome da tela ou do aviso'),
  badge: z.string().default('').describe('Texto curto ao lado do título; vazio = sem selo'),
  rows: z
    .array(
      z.object({
        label: z.string(),
        value: z.string().default(''),
        check: z.boolean().default(false).describe('Mostrar o visto verde na linha'),
        at: z.number().min(0).default(0).describe('Segundo em que a linha aparece; acompanhe a fala'),
      }),
    )
    .min(1)
    .max(4)
    .describe('Linhas do cartão. Use nomes fictícios e valores de exemplo'),
  status: z.string().default('').describe('Faixa roxa que fecha o cartão; vazio = sem faixa'),
  statusAt: z.number().min(0).default(1.5).describe('Segundo em que a faixa aparece'),
});

/** Cartão do app que se preenche linha a linha com a fala e fecha com uma faixa de resultado. */
export const BubblyCard: React.FC<z.infer<typeof bubblyCardSchema> & BaseMotionProps> = ({ icon, title, badge, rows, status, statusAt, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'snappy');
  const out = exit(frame, durationInFrames, 7);
  const s = enter(frame, fps, statusAt * fps, 'bouncy');
  const rowH = rows.length > 3 ? 82 : 92;
  const titleW = badge ? 480 : 740;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, perspective: 1800, fontFamily: BODY, color: C.ink }}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: height * ABOVE, transform: `translateY(calc(-50% + ${(1 - p) * 120 - out * 40}px)) rotateX(${(1 - p) * 30}deg) rotateY(${Math.sin(frame / 30) * 2}deg) scale(${0.92 + p * 0.08})`, opacity: Math.min(1, p * 1.6) }}>
        <div style={{ ...glass, borderRadius: 54, padding: '30px 36px 32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 20 }}>
            <span style={{ width: 92, height: 92, borderRadius: 28, background: `linear-gradient(150deg, ${C.violet}, ${C.primary})`, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <Icon name={icon} size={56} />
            </span>
            <span style={{ flex: 1, fontFamily: BRAND, fontWeight: 900, fontSize: fitText(title, titleW, 58, 0.56), letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{title}</span>
            {badge ? <span style={{ padding: '10px 24px', borderRadius: 99, background: C.soft, color: '#5535E6', fontWeight: 700, fontSize: fitText(badge, 230, 34, 0.56), whiteSpace: 'nowrap' }}>{badge}</span> : null}
          </div>
          {rows.map((r, i) => {
            const row = enter(frame, fps, r.at * fps, 'snappy');
            const ok = r.check ? enter(frame, fps, r.at * fps + 6, 'bouncy') : 0;
            const width = r.check ? 800 : 870;
            // Rótulo e valor dividem a linha na proporção do texto, para nenhum dos dois cortar.
            const size = fitText(r.label + r.value, width - 40, 46, 0.56);
            return (
              <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 20, borderTop: i ? `3px solid ${C.line}` : undefined, fontSize: size, whiteSpace: 'nowrap', opacity: Math.min(1, row * 1.5), transform: `translateX(${(1 - row) * 120}px)` }}>
                <span style={{ flex: 1, fontWeight: r.value ? 500 : 700, color: r.value ? C.muted : C.ink }}>{r.label}</span>
                {r.value ? <span style={{ fontWeight: 700 }}>{r.value}</span> : null}
                {r.check ? <Check size={54} p={ok} /> : null}
              </div>
            );
          })}
        </div>
        {status ? (
          <div style={{ height: 108, marginTop: -22, marginLeft: 70, marginRight: 70, borderRadius: 99, background: FILM, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontFamily: BRAND, fontWeight: 900, fontSize: fitText(status, 640, 52, 0.58), whiteSpace: 'nowrap', boxShadow: '0 24px 54px rgba(109,74,255,0.45), inset 0 8px 14px rgba(255,255,255,0.4)', opacity: Math.min(1, s * 2), transform: `scale(${0.6 + s * 0.4})` }}>
            {status}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- etapas */

export const bubblyPhasesSchema = z.object({
  items: z.array(z.string()).min(2).max(4).describe('Etapas, da esquerda para a direita'),
  times: z.array(z.number().min(0)).default([]).describe('Segundo em que cada etapa acende, para acompanhar a fala. Vazio = só a etapa escolhida fica acesa'),
  active: z.number().int().min(0).default(0).describe('Etapa acesa quando não há tempos (0 = primeira)'),
  y: z.number().min(0).max(1).default(0.22).describe('Altura na tela (0 = topo, 1 = base)'),
});

/** Trilha de bolhas ligadas por um fio; a etapa da vez enche de cor e cresce. */
export const BubblyPhases: React.FC<z.infer<typeof bubblyPhasesSchema> & BaseMotionProps> = ({ items, times, active, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 7);
  const cell = (width - 100) / items.length;
  const litAt = (i: number) => (times.length ? (times[i] ?? Infinity) * fps : i <= active ? 3 + i * 4 : Infinity);
  const current = times.length ? items.reduce((k, _, i) => (frame >= litAt(i) ? i : k), -1) : active;
  const reach = interpolate(current, [0, items.length - 1], [0, 1], clamp01);
  const prev = interpolate(Math.max(0, current - 1), [0, items.length - 1], [0, 1], clamp01);
  const line = current < 0 ? 0 : prev + (reach - prev) * draw(frame, litAt(current), 8);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 50, top: height * y, width: width - 100, transform: `translateY(-50%) scale(${1 - out * 0.06})` }}>
        <div style={{ position: 'absolute', left: cell / 2, right: cell / 2, top: 78, height: 14, borderRadius: 9, background: '#fff', boxShadow: '0 8px 24px rgba(40,24,110,0.3)' }}>
          <div style={{ width: `${line * 100}%`, height: '100%', borderRadius: 9, background: FILM }} />
        </div>
        <div style={{ position: 'relative', display: 'flex' }}>
          {items.map((text, i) => {
            const p = enter(frame, fps, i * 3, 'bouncy');
            const on = Number.isFinite(litAt(i)) ? enter(frame, fps, litAt(i), 'bouncy') : 0;
            const here = i === current ? on : 0;
            return (
              <div key={i} style={{ width: cell, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
                <span style={{ position: 'relative', width: 170, height: 170, borderRadius: 170, background: 'linear-gradient(160deg, #fff, #F3EFFF)', border: '4px solid #fff', boxSizing: 'border-box', boxShadow: '0 22px 50px rgba(40,24,110,0.35)', display: 'grid', placeItems: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: 84, color: on > 0.5 ? '#fff' : C.lilac, transform: `scale(${p * (0.84 + here * 0.2)})` }}>
                  <span style={{ position: 'absolute', inset: 0, borderRadius: 170, background: `linear-gradient(150deg, ${C.violet}, ${C.primary} 55%, ${C.rose})`, transform: `scale(${on})` }} />
                  <span style={{ position: 'relative' }}>{i + 1}</span>
                </span>
                <span style={{ padding: '8px 26px', borderRadius: 99, background: here > 0.5 ? C.primary : '#fff', color: here > 0.5 ? '#fff' : '#5535E6', fontFamily: BRAND, fontWeight: 900, fontSize: fitText(text, cell - 70, 54, 0.58), whiteSpace: 'nowrap', boxShadow: '0 14px 30px rgba(40,24,110,0.28)', transform: `scale(${p})` }}>{text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
