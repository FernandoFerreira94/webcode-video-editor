import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { fitText } from '../ad/base';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { alpha, isLight } from '../scenes/base';

export const layersExplodeSchema = z.object({
  title: z.string().default('Olá, Marina').describe('Título no alto da tela do aplicativo'),
  sub: z.string().default('Seu dia em um só lugar').describe('Linha pequena embaixo do título'),
  cards: z
    .array(z.object({ title: z.string(), value: z.string() }))
    .min(1)
    .max(3)
    .default([
      { title: 'Vendas de hoje', value: 'R$ 2.480' },
      { title: 'Clientes', value: '86' },
      { title: 'Pedidos', value: '12' },
    ])
    .describe('Cartões da tela; o primeiro é o grande'),
  button: z.string().default('Novo pedido').describe('Texto do botão'),
  layers: z
    .array(z.string())
    .max(5)
    .default(['Fundo', 'Cabeçalho', 'Cartões', 'Dados', 'Ação'])
    .describe('Nome de cada camada, do fundo para a frente: fundo, cabeçalho, cartões, textos dos cartões, botão. Vazio esconde a legenda'),
  src: z.string().default('').describe('Imagem em public/ para o fundo da tela (ex: "media/print.png"); vazio = fundo do estilo'),
  background: z.string().default('').describe('Cor do fundo atrás da tela, em #RRGGBB (vazio = cor do estilo)'),
});

/** Tela do aplicativo, em px, e a folga das bordas. */
const [W, H, PAD] = [600, 1150, 44];
const CAMERA = 2100;
const COUNT = 5;
const [TURN, PITCH] = [-46, 12];
const rad = (deg: number) => (deg * Math.PI) / 180;

/** A mesma conta do CSS (`rotateX() rotateY()` com perspectiva), para a legenda achar a camada na tela. */
const project = (x: number, y: number, z: number, turn: number, pitch: number) => {
  const [x1, z1] = [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
  const [y2, z2] = [y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
  const s = CAMERA / (CAMERA - z2);
  return { x: x1 * s, y: y2 * s };
};

/** Uma tela de aplicativo que abre no espaço, camada por camada, e se remonta. */
export const LayersExplode: React.FC<z.infer<typeof layersExplodeSchema> & BaseMotionProps> = ({ title, sub, cards, button, layers, src, background, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = useTokens();
  const { primary, accent, surface, bg, text, muted } = t.colors;
  const scale = Math.min(width / 1080, height / 1700);
  const back = background || bg;
  /** Legenda e contorno de vidro ficam sobre o fundo, não sobre a tela: a cor acompanha o fundo. */
  const line = background ? (isLight(back) ? '#17142B' : '#FFFFFF') : text;
  // Num estilo claro, misturar texto na superfície dá cinza sujo: os cartões viram brancos e o escurecido fica leve.
  const light = isLight(surface);
  const card = (amount: number) => (light ? `color-mix(in srgb, ${primary} ${amount * 0.6}%, #FFFFFF)` : `color-mix(in srgb, ${text} ${amount}%, ${surface})`);
  const onAccent = light ? text : bg;

  const pIn = enter(frame, fps, 0, 'smooth');
  const pOut = exit(frame, durationInFrames, 9);
  // Curvas com fim marcado: a tela precisa estar inteira de novo antes de sair.
  const openAt = Math.min(0.55 * fps, durationInFrames * 0.14);
  const openFor = Math.min(0.95 * fps, durationInFrames * 0.22);
  const closeAt = durationInFrames - 9 - Math.min(0.35 * fps, durationInFrames * 0.08) - openFor;
  const opening = (delay: number) => interpolate(frame, [openAt + delay, openAt + delay + openFor * 0.8], [0, 1], { ...clamp01, easing: Easing.bezier(0.6, 0, 0.12, 1.12) });
  const closing = (delay: number) => interpolate(frame, [closeAt + delay, closeAt + delay + openFor * 0.8], [0, 1], { ...clamp01, easing: Easing.bezier(0.7, -0.12, 0.2, 1) });
  const camera = interpolate(frame, [openAt, openAt + openFor, closeAt, closeAt + openFor], [0, 1, 1, 0], { ...clamp01, easing: Easing.inOut(Easing.cubic) });
  const drift = Math.sin((frame / fps) * 0.9) * 3 * camera;
  const [turn, pitch] = [TURN * camera + drift, PITCH * camera];

  // Enquanto está aberta, a atenção passa por cada camada, do fundo para a frente.
  const tour = interpolate(frame, [openAt + openFor * 0.9, closeAt], [-0.4, COUNT - 0.6], clamp01);
  const focus = (i: number) => camera * Math.max(0, 1 - Math.abs(tour - i) * 1.25);

  // Soma de vãos que nunca ficam negativos: por mais que uma camada se adiante, nenhuma troca de ordem com a vizinha.
  const gaps = Array.from({ length: COUNT - 1 }, (_, k) => {
    const lag = openFor * 0.07;
    return Math.max(0, opening((COUNT - 2 - k) * lag) - closing(k * lag)) * 208;
  });
  const total = gaps.reduce((sum, g) => sum + g, 0);
  const depth = (i: number) => gaps.slice(0, i).reduce((sum, g) => sum + g, 0) - total / 2 + focus(i) * 34;
  /** Quem está na frente da camada em foco fica translúcido, para ela aparecer inteira. */
  const veil = (i: number) => Math.max(0, ...Array.from({ length: i }, (_, j) => focus(j)));

  const corner: React.CSSProperties = { position: 'absolute', borderRadius: 34 };
  const [hero, ...small] = cards;
  const smallWidth = (W - PAD * 2 - 24) / Math.max(1, small.length) + (small.length > 1 ? 0 : 24);
  const label: React.CSSProperties = { fontFamily: t.fonts.body, fontWeight: 600, fontSize: 27, whiteSpace: 'nowrap' };
  const number = (value: string, room: number, size: number): React.CSSProperties => ({ fontFamily: t.fonts.body, fontWeight: 800, fontSize: fitText(value, room, size), lineHeight: 1.1, letterSpacing: '-0.03em', whiteSpace: 'nowrap' });

  const content: React.ReactNode[] = [
    <div key="fundo" style={{ position: 'absolute', inset: 0, borderRadius: 72, overflow: 'hidden', background: `linear-gradient(165deg, color-mix(in srgb, ${primary} 26%, ${surface}), ${surface} 45%, ${bg})`, boxShadow: `inset 0 0 0 10px ${bg}, inset 0 0 0 13px ${alpha('#FFFFFF', 0.22)}` }}>
      {src ? <Img src={/^https?:/.test(src) ? src : staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
    </div>,
    <div key="cabecalho" style={{ position: 'absolute', left: PAD, right: PAD, top: 66, display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ width: 84, height: 84, borderRadius: 84, flexShrink: 0, background: `linear-gradient(135deg, ${accent}, ${primary})` }} />
      <div style={{ minWidth: 0, color: text }}>
        <div style={{ fontFamily: t.fonts.body, fontWeight: 800, fontSize: fitText(title, 400, 44), letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{title}</div>
        <div style={{ ...label, fontSize: fitText(sub, 400, 26, 0.54), color: muted, marginTop: 4 }}>{sub}</div>
      </div>
    </div>,
    <React.Fragment key="cartoes">
      <div style={{ ...corner, left: PAD, right: PAD, top: 206, height: 330, background: `linear-gradient(135deg, ${primary}, color-mix(in srgb, ${primary} 60%, ${accent}))` }}>
        <svg viewBox="0 0 512 130" style={{ position: 'absolute', left: 0, bottom: 22, width: '100%' }}>
          <path d="M28 104C92 96 110 58 166 66s74 38 128 14 88-66 190-62" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" />
          <circle cx={484} cy={18} r={14} fill="#fff" />
        </svg>
      </div>
      {small.map((_, i) => (
        <div key={i} style={{ ...corner, left: PAD + i * (smallWidth + 24), top: 562, width: smallWidth, height: 210, background: card(11) }} />
      ))}
      <div style={{ ...corner, left: PAD, right: PAD, top: 798, height: 128, background: card(7) }}>
        {[0.62, 0.42].map((w, i) => (
          <div key={w} style={{ position: 'absolute', left: 30, top: 36 + i * 36, height: 18, width: `${w * 100}%`, borderRadius: 9, background: alpha(text, i ? 0.16 : 0.32) }} />
        ))}
      </div>
    </React.Fragment>,
    <React.Fragment key="dados">
      <div style={{ position: 'absolute', left: PAD + 32, top: 236, color: '#fff' }}>
        <div style={{ ...label, opacity: 0.86 }}>{hero.title}</div>
        <div style={number(hero.value, 440, 88)}>{hero.value}</div>
      </div>
      {small.map((c, i) => (
        <div key={i} style={{ position: 'absolute', left: PAD + i * (smallWidth + 24) + 28, top: 592, color: text }}>
          <div style={{ ...label, color: muted }}>{c.title}</div>
          <div style={number(c.value, smallWidth - 56, 82)}>{c.value}</div>
        </div>
      ))}
    </React.Fragment>,
    <div key="acao" style={{ position: 'absolute', left: PAD, right: PAD, top: 968, height: 112, borderRadius: 56, background: accent, color: onAccent, display: 'grid', placeItems: 'center', fontFamily: t.fonts.body, fontWeight: 800, fontSize: fitText(button, 400, 40), whiteSpace: 'nowrap' }}>{button}</div>,
  ];

  const center = { x: width / 2, y: height / 2 };
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, frame / 6) * (1 - pOut) }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 60% at 50% 50%, ${alpha(back, background ? 1 : 0.94)} 40%, ${alpha(back, background ? 1 : 0.55)} 100%)` }} />
      <AbsoluteFill style={{ opacity: camera * 0.55, background: `radial-gradient(ellipse 55% 32% at 50% 52%, ${primary}, transparent)` }} />
      <div
        style={{
          position: 'absolute',
          left: center.x,
          top: center.y,
          perspective: CAMERA,
          perspectiveOrigin: '0 0',
          transform: `translateY(${(1 - pIn) * 260}px) scale(${scale * (0.86 + 0.14 * pIn) * (1 - 0.06 * pOut) * (1.16 - 0.29 * camera)})`,
        }}
      >
        <div style={{ transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: `rotateX(${pitch}deg) rotateY(${turn}deg)` }}>
          {content.map((node, i) => {
            const lit = focus(i);
            const dim = camera * (1 - lit) * (light ? 0.1 : 0.3);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: -W / 2,
                  top: -H / 2,
                  width: W,
                  height: H,
                  opacity: 1 - 0.8 * veil(i),
                  transform: `translateZ(${depth(i) + i * 0.6}px)`,
                  filter: `brightness(${1 - dim}) drop-shadow(${26 * camera}px ${30 * camera}px ${22 * camera}px rgba(0,0,0,${(light ? 0.28 : 0.55) * camera}))`,
                }}
              >
                {/* A lâmina de vidro que carrega a camada: só existe com a tela aberta. */}
                {i ? <div style={{ position: 'absolute', inset: 0, borderRadius: 72, border: `${2 + lit * 3}px solid ${lit > 0.02 ? `color-mix(in srgb, ${accent} ${lit * 100}%, ${alpha(line, 0.35)})` : alpha(line, 0.35)}`, background: `linear-gradient(120deg, ${alpha(line, light ? 0.3 : 0.1)}, ${alpha(line, light ? 0.16 : 0.02)} 45%)`, opacity: camera }} /> : null}
                {node}
              </div>
            );
          })}
        </div>
        {/* Legendas planas, sempre de frente para quem lê: em cima e embaixo, alternadas. */}
        <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {layers.slice(0, COUNT).map((name, i) => {
            if (!name) return null;
            const up = i % 2 === 0;
            const at = project(0, (up ? -1 : 1) * (H / 2), depth(i), rad(turn), rad(pitch));
            const show = interpolate(frame, [openAt + openFor * 0.7 + i * 2.5, openAt + openFor * 0.7 + i * 2.5 + 9, closeAt - 6, closeAt + 2], [0, 1, 1, 0], { ...clamp01, easing: Easing.out(Easing.cubic) });
            const lit = focus(i);
            const reach = (up ? -1 : 1) * 92 * show;
            const size = 38 + lit * 8;
            const w = name.length * size * 0.6 + 52;
            // A placa da ponta não pode sair da tela.
            const limit = width / 2 / scale - w / 2 - 24;
            const x = Math.min(limit, Math.max(-limit, at.x));
            const y = at.y + reach + (up ? -34 : 34);
            return (
              <g key={i} opacity={show * (0.72 + 0.28 * lit)}>
                <line x1={at.x} y1={at.y} x2={at.x} y2={at.y + reach} stroke={lit > 0.3 ? accent : line} strokeWidth={4} strokeLinecap="round" />
                <circle cx={at.x} cy={at.y} r={8 + lit * 5} fill={lit > 0.3 ? accent : line} />
                <rect x={x - w / 2} y={y - 36} width={w} height={72} rx={36} fill={lit > 0.3 ? accent : surface} stroke={alpha(text, 0.25)} strokeWidth={2} />
                <text x={x} y={y + size * 0.35} textAnchor="middle" fill={lit > 0.3 ? onAccent : text} style={{ fontFamily: t.fonts.body, fontWeight: 700, fontSize: size }}>
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
