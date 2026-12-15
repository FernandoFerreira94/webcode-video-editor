import React, { useId } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { draw, fitText } from '../ad/base';
import { TopShade, alpha, sceneFields } from '../scenes/base';
import { fontFamily } from '../type/fonts';
import { mergeEm, parseRich } from '../type/rich';
import { NEON, WEBCODE as W } from './colors';
import { NeonBackdrop, NeonFrame, WindowDots } from './neon';
import { WebCodeSymbol } from './Symbol';

/** Itens que mostram o que a WebCode faz: código, automação, painel, sistema por dentro e a chamada final. */

const DISPLAY = fontFamily('montserrat');
const TECH = fontFamily('grotesk');
const BODY = fontFamily('inter');
const MONO = fontFamily('mono');
const BRIGHT = 'linear-gradient(100deg, #4CC4FF, #93A0FF 30%, #CF8BFF 60%, #FF7BFF)';
const clipText: React.CSSProperties = { backgroundImage: BRIGHT, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' };

const Check: React.FC<{ size: number; p: number }> = ({ size, p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
  </svg>
);

/* --------------------------------------------------------------- terminal */

export const webcodeTerminalSchema = z.object({
  prompt: z.string().default('Crie uma agenda online').describe('Pedido digitado, até 28 letras'),
  code: z
    .string()
    .default("const agenda = criar({\n  cliente: 'Marina',\n  horario: '14:00',\n  aviso: true,\n});")
    .describe('Código que se escreve sozinho, até 6 linhas curtas (28 letras)'),
  steps: z.array(z.string()).min(1).max(3).default(['Telas prontas', 'Testes passando']).describe('Etapas que vão sendo concluídas'),
  status: z.string().default('No ar').describe('Selo do fim'),
});

const TOKEN = /('[^']*'|"[^"]*"|\b(?:const|let|return|await|async|function|import|from|export|if|true|false|new)\b|\b\w+(?=\()|\b\w+(?=:)|\b\d+\b)/g;
const tokenColor = (t: string) => {
  if (/^['"]/.test(t)) return '#7BE7B0';
  if (/^(true|false|\d+)$/.test(t)) return '#FFB86B';
  return /^(const|let|return|await|async|function|import|from|export|if|new)$/.test(t) ? '#FF7BEA' : '#6FC6FF';
};

/** O pedido é digitado, o código se escreve colorido e as etapas fecham uma a uma. */
export const WebcodeTerminal: React.FC<z.infer<typeof webcodeTerminalSchema> & BaseMotionProps> = ({ prompt, code, steps, status, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = code.split('\n').slice(0, 6);
  const total = lines.join('').length;
  // Tudo cabe em 72% da duração, para o selo do fim ficar na tela.
  const end = durationInFrames * 0.72;
  const codeFrom = 8 + prompt.length * 0.7;
  const codeTo = codeFrom + (end - codeFrom) * 0.55;
  const written = Math.floor(interpolate(frame, [codeFrom, codeTo], [0, total], clamp01));
  const stepAt = (i: number) => codeTo + ((end - codeTo) * (i + 0.6)) / steps.length;
  const progress = interpolate(frame, [codeFrom, stepAt(steps.length - 1)], [0, 1], { ...clamp01, easing: ease.inOut });
  const done = enter(frame, fps, stepAt(steps.length - 1) + 5, 'bouncy');
  const font = Math.min(42, 720 / (Math.max(...lines.map((l) => l.length)) * 0.6));
  let before = 0;
  const bodyH = 340;
  return (
    <NeonFrame
      width={920}
      height={170 + bodyH + steps.length * 78 + 80}
      durationInFrames={durationInFrames}
      outside={
        status ? (
          <div style={{ position: 'absolute', right: -24, top: -58, display: 'flex', alignItems: 'center', gap: 18, padding: '16px 38px 16px 18px', borderRadius: 99, background: '#fff', color: '#17142B', fontFamily: BODY, fontWeight: 900, fontSize: 46, boxShadow: `0 24px 60px ${alpha(W.violet, 0.75)}`, transform: `scale(${done}) rotate(${3 + (1 - done) * 16}deg)` }}>
            <WebCodeSymbol size={84} rotate={frame * 2} />
            {status}
          </div>
        ) : null
      }
    >
      <div style={{ height: 78, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', background: 'rgba(255,255,255,0.05)', borderBottom: '2px solid rgba(255,255,255,0.08)' }}>
        <WindowDots />
      </div>
      <div style={{ height: 92, display: 'flex', alignItems: 'center', gap: 18, padding: '0 36px', fontFamily: MONO, fontWeight: 700, fontSize: fitText(prompt, 780, 44, 0.6), color: '#fff', whiteSpace: 'pre' }}>
        <svg width={26} height={34} viewBox="0 0 26 34" fill="none" stroke={W.magenta} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 5l15 12L5 29" />
        </svg>
        <span>
          {prompt.slice(0, Math.max(0, Math.floor((frame - 5) * 1.4)))}
          {frame < codeFrom ? <span style={{ color: W.cyan }}>▌</span> : null}
        </span>
      </div>
      <div style={{ position: 'relative', height: bodyH, margin: '0 28px', padding: '20px 0', boxSizing: 'border-box', borderRadius: 26, background: 'rgba(0,0,0,0.38)', fontFamily: MONO, fontWeight: 700, fontSize: font, lineHeight: `${300 / Math.max(5, lines.length)}px`, color: '#D6D2F2', overflow: 'hidden' }}>
        {lines.map((l, i) => {
          const start = before;
          before += l.length;
          const shown = Math.max(0, Math.min(l.length, written - start));
          const active = written >= start && written < before && frame >= codeFrom;
          let pos = 0;
          return (
            <div key={i} style={{ display: 'flex', whiteSpace: 'pre', background: active ? alpha(W.blue, 0.22) : undefined }}>
              <span style={{ width: 74, textAlign: 'right', paddingRight: 24, boxSizing: 'border-box', color: '#5D5885' }}>{i + 1}</span>
              <span>
                {l.split(TOKEN).map((t, k) => {
                  const part = t.slice(0, Math.max(0, shown - pos));
                  pos += t.length;
                  // O split com grupo alterna texto comum (par) e pedaço reconhecido (ímpar).
                  return (
                    <span key={k} style={{ color: k % 2 ? tokenColor(t) : undefined }}>
                      {part}
                    </span>
                  );
                })}
                {active ? <span style={{ color: W.magenta }}>▌</span> : null}
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ padding: '22px 36px 0', fontFamily: BODY }}>
        {steps.map((s, i) => {
          const on = enter(frame, fps, stepAt(i), 'bouncy');
          const seen = enter(frame, fps, codeTo - 4 + i * 3, 'snappy');
          return (
            <div key={i} style={{ height: 78, display: 'flex', alignItems: 'center', gap: 22, opacity: Math.min(1, seen), transform: `translateX(${(1 - seen) * 60}px)` }}>
              <span style={{ position: 'relative', width: 48, height: 48 }}>
                <svg width={48} height={48} viewBox="0 0 48 48" style={{ position: 'absolute', transform: `rotate(${frame * 14}deg)`, opacity: 1 - Math.min(1, on) }}>
                  <circle cx={24} cy={24} r={19} fill="none" stroke={W.cyan} strokeWidth={5} strokeLinecap="round" strokeDasharray="60 120" />
                </svg>
                <span style={{ position: 'absolute', inset: 0, borderRadius: 48, background: NEON, display: 'grid', placeItems: 'center', transform: `scale(${on})` }}>
                  <Check size={28} p={draw(frame, stepAt(i) + 3, 8)} />
                </span>
              </span>
              <span style={{ fontWeight: 700, fontSize: 38, color: frame >= stepAt(i) ? '#fff' : W.muted }}>{s}</span>
            </div>
          );
        })}
        <div style={{ marginTop: 16, height: 14, borderRadius: 14, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
          <div style={{ width: `${progress * 100}%`, height: '100%', borderRadius: 14, background: NEON }} />
        </div>
      </div>
    </NeonFrame>
  );
};

/* -------------------------------------------------------------- automação */

/** Desenho de cada ícone, em traço. A IA não tem: no lugar entra o símbolo da WebCode. */
const ICONS = {
  mensagem: 'M4 5h16v11H10l-5 4v-4H4z',
  ia: '',
  calendario: 'M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4',
  aviso: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  pagamento: 'M3 6h18v12H3zM3 10h18M7 15h4',
  dados: 'M4 6c0-3.5 16-3.5 16 0v12c0 3.5-16 3.5-16 0zM4 6c0 3.5 16 3.5 16 0M4 12c0 3.5 16 3.5 16 0',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-9 16-9 16 0',
} as const;
type IconName = keyof typeof ICONS;

export const webcodeAutomationSchema = z.object({
  steps: z
    .array(z.object({ icon: z.enum(Object.keys(ICONS) as [IconName, ...IconName[]]), title: z.string(), sub: z.string().default('') }))
    .min(2)
    .max(4)
    .describe('Etapas, de cima para baixo. Ícones: mensagem, ia, calendario, aviso, pagamento, dados, pessoa'),
  stagger: z.number().default(0.5).describe('Segundos entre uma etapa e outra; acompanhe a fala'),
});

/** Cartões ligados por um cabo de luz: o pulso desce e acende cada etapa quando chega. */
export const WebcodeAutomation: React.FC<z.infer<typeof webcodeAutomationSchema> & BaseMotionProps> = ({ steps, stagger, durationInFrames }) => {
  const id = useId();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 8);
  const CW = 700;
  const CH = 186;
  const step = CH + 104;
  const top = (height - (steps.length * step - 104)) / 2;
  const at = (i: number) => 4 + i * stagger * fps;
  const x = (i: number) => (i % 2 ? width - CW - 56 : 56);
  const cable = (i: number) => {
    const x1 = x(i) + CW / 2;
    const x2 = x(i + 1) + CW / 2;
    const y1 = top + i * step + CH;
    const y2 = top + (i + 1) * step;
    return `M${x1} ${y1}C${x1} ${y1 + 70} ${x2} ${y2 - 70} ${x2} ${y2}`;
  };
  const tints = [W.cyan, W.blue, W.violet, W.magenta, W.violet];
  return (
    <AbsoluteFill style={{ opacity: 1 - out, fontFamily: BODY, transform: `scale(${1 - out * 0.05})` }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={top} x2={width} y2={height - top}>
            <stop offset="0" stopColor={W.cyan} />
            <stop offset="0.5" stopColor={W.violet} />
            <stop offset="1" stopColor={W.magenta} />
          </linearGradient>
        </defs>
        {steps.slice(1).map((_, i) => {
          const p = interpolate(frame, [at(i) + 5, at(i + 1)], [0, 1], { ...clamp01, easing: ease.inOut });
          if (p <= 0) return null;
          // Depois de ligado, um pulso continua passando: o fluxo está vivo.
          const loop = p >= 1 ? ((frame - at(i + 1)) / 26 + i * 0.3) % 1 : p;
          return (
            <g key={i} fill="none" strokeLinecap="round">
              <path d={cable(i)} pathLength={1} stroke={`url(#${id})`} strokeWidth={26} opacity={0.22} strokeDasharray={`${p} 2`} />
              <path d={cable(i)} pathLength={1} stroke={`url(#${id})`} strokeWidth={9} strokeDasharray={`${p} 2`} />
              <path d={cable(i)} pathLength={1} stroke="#fff" strokeWidth={13} strokeDasharray="0.1 3" strokeDashoffset={-loop * 0.9} opacity={p >= 1 ? Math.sin(loop * Math.PI) : 1} />
            </g>
          );
        })}
      </svg>
      {steps.map((s, i) => {
        const since = frame - at(i);
        if (since < 0) return null;
        const p = enter(since, fps, 0, 'bouncy');
        const hit = Math.max(0, 1 - since / 14);
        const ia = s.icon === 'ia';
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x(i),
              top: top + i * step + Math.sin(frame / 22 + i * 1.4) * 4,
              width: CW,
              height: CH,
              borderRadius: 46,
              background: ia ? NEON : `linear-gradient(110deg, ${alpha(W.cyan, 0.9)}, ${alpha(W.violet, 0.5)} 45%, ${alpha(W.magenta, 0.9)})`,
              boxShadow: `0 30px 70px rgba(0,0,0,0.55), 0 0 ${30 + hit * 90}px ${alpha(ia ? W.magenta : W.violet, 0.35 + hit * 0.5)}`,
              opacity: Math.min(1, p * 2),
              transform: `translateX(${(1 - p) * (i % 2 ? 180 : -180)}px) scale(${0.8 + p * 0.2})`,
            }}
          >
            <div style={{ position: 'absolute', inset: 4, borderRadius: 42, background: ia ? 'linear-gradient(120deg, #1A1650, #3B1173)' : 'linear-gradient(150deg, #1B1635, #0C0919)', display: 'flex', alignItems: 'center', gap: 28, padding: '0 30px 0 26px' }}>
              <div style={{ width: 126, height: 126, borderRadius: 36, display: 'grid', placeItems: 'center', flexShrink: 0, background: ia ? 'rgba(255,255,255,0.08)' : `linear-gradient(140deg, ${tints[i]}, ${tints[i + 1]})` }}>
                {ia ? (
                  <WebCodeSymbol size={130} rotate={frame * 3} pulse={(frame / 24) % 1} />
                ) : (
                  <svg width={70} height={70} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
                    <path d={ICONS[s.icon]} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(since, 3, 14)} />
                  </svg>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: DISPLAY, fontWeight: 900, letterSpacing: '-0.03em', fontSize: fitText(s.title, 400, 52, 0.64), color: '#fff', whiteSpace: 'nowrap' }}>{s.title}</div>
                {s.sub ? <div style={{ marginTop: 6, fontWeight: 500, fontSize: fitText(s.sub, 400, 34, 0.54), color: '#C3BEE6', whiteSpace: 'nowrap' }}>{s.sub}</div> : null}
              </div>
              <div style={{ width: 54, height: 54, borderRadius: 54, background: '#19A86C', display: 'grid', placeItems: 'center', transform: `scale(${draw(since, 10, 9)})`, flexShrink: 0 }}>
                <Check size={32} p={draw(since, 13, 8)} />
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- painel */

export const webcodeDashboardSchema = z.object({
  title: z.string().default('Painel do negócio'),
  label: z.string().default('Pedidos no mês').describe('O que o número grande mede'),
  value: z.number().default(248).describe('Número grande; a curva do gráfico é só ilustração'),
  prefix: z.string().default(''),
  suffix: z.string().default(''),
  rows: z.array(z.object({ name: z.string(), value: z.string() })).max(3).describe('Cartões pequenos de baixo'),
});

const CURVE = [0.18, 0.3, 0.26, 0.46, 0.42, 0.63, 0.72, 0.95];
const GRAPH = { w: 848, h: 300 };
const CURVE_POINTS = CURVE.map((v, i) => [(i / (CURVE.length - 1)) * GRAPH.w, GRAPH.h - v * GRAPH.h * 0.9] as const);
/** Altura da curva em p (0 a 1). Amostrada em muitos pontos retos, o ponto de luz nunca sai da linha. */
const curveY = (p: number) => {
  const at = p * (CURVE.length - 1);
  const i = Math.min(CURVE.length - 2, Math.floor(at));
  const t = at - i;
  const smooth = t * t * (3 - 2 * t);
  return CURVE_POINTS[i][1] + (CURVE_POINTS[i + 1][1] - CURVE_POINTS[i][1]) * smooth;
};
const CURVE_PATH = `M${Array.from({ length: 85 }, (_, i) => `${(i / 84) * GRAPH.w} ${curveY(i / 84)}`).join('L')}`;

/** Painel de sistema: o número conta, a curva se desenha com um ponto de luz na ponta e os cartões sobem. */
export const WebcodeDashboard: React.FC<z.infer<typeof webcodeDashboardSchema> & BaseMotionProps> = ({ title, label, value, prefix, suffix, rows, durationInFrames }) => {
  const id = useId();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [14, 50], [0, 1], { ...clamp01, easing: ease.inOut });
  const counted = Math.round(value * interpolate(frame, [12, 50], [0, 1], { ...clamp01, easing: ease.out }));
  const format = (n: number) => `${prefix}${n.toLocaleString('pt-BR')}${suffix}`;
  const tip = { x: p * GRAPH.w, y: curveY(p) };
  return (
    <NeonFrame width={940} height={rows.length ? 880 : 690} durationInFrames={durationInFrames}>
      <div style={{ padding: '38px 46px', fontFamily: BODY, color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, height: 70 }}>
          <WebCodeSymbol size={84} rotate={frame * 0.8} />
          <span style={{ flex: 1, fontFamily: DISPLAY, fontWeight: 900, fontSize: fitText(title, 560, 42, 0.64), letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{title}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 99, background: 'rgba(37,211,140,0.16)', color: '#63EDB2', fontWeight: 700, fontSize: 26 }}>
            <span style={{ width: 14, height: 14, borderRadius: 14, background: '#2BE39A', opacity: 0.5 + 0.5 * Math.abs(Math.sin(frame / 8)) }} />
            ao vivo
          </span>
        </div>
        <div style={{ marginTop: 26, fontWeight: 500, fontSize: 36, color: '#B4AEDA' }}>{label}</div>
        <div style={{ ...clipText, display: 'inline-block', paddingRight: 12, fontFamily: DISPLAY, fontWeight: 900, fontSize: fitText(format(value), 820, 158, 0.66), lineHeight: 1.12, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{format(counted)}</div>
        <svg width={GRAPH.w} height={GRAPH.h} style={{ display: 'block', overflow: 'visible', marginTop: 4 }}>
          <defs>
            <linearGradient id={`${id}s`} x1="0" x2="1">
              <stop offset="0" stopColor={W.cyan} />
              <stop offset="0.55" stopColor={W.violet} />
              <stop offset="1" stopColor={W.magenta} />
            </linearGradient>
            <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={W.violet} stopOpacity="0.55" />
              <stop offset="1" stopColor={W.blue} stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}c`}>
              <rect x={0} y={-40} width={tip.x} height={GRAPH.h + 40} />
            </clipPath>
          </defs>
          {[0.1, 0.4, 0.7, 1].map((y) => (
            <line key={y} x1={0} x2={GRAPH.w} y1={GRAPH.h * y} y2={GRAPH.h * y} stroke="#fff" strokeWidth={2} opacity={0.08} />
          ))}
          <g clipPath={`url(#${id}c)`}>
            <path d={`${CURVE_PATH}V${GRAPH.h}H0Z`} fill={`url(#${id}a)`} />
            <path d={CURVE_PATH} fill="none" stroke={`url(#${id}s)`} strokeWidth={10} strokeLinejoin="round" />
          </g>
          {p > 0 ? (
            <>
              <circle cx={tip.x} cy={tip.y} r={30 + Math.sin(frame / 5) * 7} fill={W.magenta} opacity={0.3} />
              <circle cx={tip.x} cy={tip.y} r={14} fill="#fff" />
            </>
          ) : null}
        </svg>
        <div style={{ display: 'flex', gap: 20, marginTop: 34 }}>
          {rows.map((r, i) => {
            const on = enter(frame, fps, 30 + i * 5, 'bouncy');
            const w = (GRAPH.w - 20 * (rows.length - 1)) / rows.length;
            return (
              <div key={i} style={{ width: w, height: 156, boxSizing: 'border-box', padding: '24px 26px', borderRadius: 30, background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(255,255,255,0.1)', opacity: Math.min(1, on), transform: `translateY(${(1 - on) * 90}px)` }}>
                <div style={{ fontWeight: 500, fontSize: fitText(r.name, w - 56, 28, 0.56), color: '#B4AEDA', whiteSpace: 'nowrap' }}>{r.name}</div>
                <div style={{ marginTop: 8, fontFamily: DISPLAY, fontWeight: 900, fontSize: fitText(r.value, w - 56, 54, 0.66), letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{r.value}</div>
              </div>
            );
          })}
        </div>
      </div>
    </NeonFrame>
  );
};

/* ---------------------------------------------------------------- camadas */

export const webcodeLayersSchema = z.object({
  items: z
    .array(z.object({ title: z.string(), sub: z.string().default('') }))
    .min(2)
    .max(4)
    .describe('Camadas, de cima para baixo. O desenho segue a ordem: tela, regras, dados, IA'),
  stagger: z.number().default(0.4).describe('Segundos entre uma camada e outra; acompanhe a fala'),
});

/** O desenho de cada camada, visto de cima, num quadro de 400 x 400. */
const LayerArt: React.FC<{ kind: number }> = ({ kind }) => {
  const frame = useCurrentFrame();
  if (kind === 0)
    return (
      <>
        <rect x={34} y={34} width={332} height={44} rx={14} fill="#fff" opacity={0.28} />
        <rect x={34} y={98} width={332} height={136} rx={22} fill="#fff" opacity={0.85} />
        <rect x={60} y={126} width={170} height={22} rx={11} fill={W.blue} />
        <rect x={60} y={180} width={110} height={32} rx={16} fill={W.magenta} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={34 + i * 116} y={254} width={100} height={112} rx={20} fill="#fff" opacity={0.4} />
        ))}
      </>
    );
  if (kind === 1) {
    const wires = 'M86 90H200V200H314M200 200V312H90M314 200V314';
    return (
      <g stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none">
        <path d={wires} opacity={0.6} />
        <path d={wires} pathLength={1} strokeWidth={14} strokeDasharray="0.06 0.27" strokeDashoffset={-frame / 60} />
        {[[86, 90], [200, 200], [314, 200], [90, 312], [314, 314]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={30} fill={W.violet} />
        ))}
      </g>
    );
  }
  return (
    <>
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={36 + (i % 4) * 84} y={36 + Math.floor(i / 4) * 67} width={74} height={54} rx={12} fill="#fff" opacity={i < 4 ? 0.85 : 0.18 + 0.4 * Math.abs(Math.sin(frame / 12 + random(`dado-${i}`) * 9))} />
      ))}
    </>
  );
};

/** O sistema aberto em camadas: as placas caem empilhadas, se afastam e um feixe de luz atravessa todas. */
export const WebcodeLayers: React.FC<z.infer<typeof webcodeLayersSchema> & BaseMotionProps> = ({ items, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 9);
  const open = enter(frame, fps, 8, 'smooth') * (1 - out * 0.7);
  const SIDE = 400;
  const spread = 44 + ((items.length === 4 ? 244 : 280) - 44) * open;
  const cx = 326;
  const levelY = (i: number) => height / 2 + (i - (items.length - 1) / 2) * spread;
  const tints = [[W.cyan, W.blue], [W.blue, W.violet], [W.violet, '#B52BFF'], ['#B52BFF', W.magenta]];
  const beam = ((frame / 34) % 1) * (items.length + 0.6);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 10%, ${alpha(W.bg, 0.82)} 28%, ${alpha(W.bg, 0.82)} 72%, transparent 90%)`, opacity: Math.min(1, frame / 8) }} />
      {/* De baixo para cima, para a camada do alto cobrir a de baixo */}
      {items.map((_, k) => {
        const i = items.length - 1 - k;
        const p = enter(frame, fps, 1 + k * 2, 'bouncy');
        const y = levelY(i) + Math.sin(frame / 24 + i) * 6 - (1 - p) * 500;
        const lit = Math.max(0, 1 - Math.abs(beam - i - 0.3) * 1.6);
        const [a, b] = tints[i];
        const plate: React.CSSProperties = {
          position: 'absolute',
          left: cx,
          width: SIDE,
          height: SIDE,
          boxSizing: 'border-box',
          borderRadius: 54,
          background: `linear-gradient(135deg, ${a}, ${b})`,
          opacity: Math.min(1, p * 2),
          transform: `translate(-50%,-50%) rotateX(58deg) rotateZ(-45deg) scale(${0.6 + p * 0.4})`,
        };
        return (
          <React.Fragment key={i}>
            {/* Espessura da placa */}
            {[26, 17, 8].map((d) => (
              <div key={d} style={{ ...plate, top: y + d, filter: 'brightness(0.45)' }} />
            ))}
            <div style={{ ...plate, top: y, border: '4px solid rgba(255,255,255,0.5)', boxShadow: `0 0 ${40 + lit * 90}px ${alpha(b, 0.5 + lit * 0.5)}`, display: 'grid', placeItems: 'center' }}>
              {i === 3 ? (
                <WebCodeSymbol size={390} rotate={frame * 1.5} style={{ filter: 'brightness(0) invert(1)' }} />
              ) : (
                <svg viewBox="0 0 400 400" width="100%" height="100%">
                  <LayerArt kind={i} />
                </svg>
              )}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 50, background: '#fff', opacity: lit * 0.28 }} />
            </div>
          </React.Fragment>
        );
      })}
      {items.map((it, i) => {
        const p = enter(frame, fps, 14 + i * stagger * fps, 'snappy');
        return (
          <div key={i} style={{ position: 'absolute', left: cx + 262, right: 40, top: levelY(i) - 60, height: 120, display: 'flex', alignItems: 'center', opacity: Math.min(1, p) }}>
            <span style={{ width: 58 * p, height: 5, borderRadius: 5, background: `linear-gradient(90deg, transparent, ${tints[i][1]})`, flexShrink: 0 }} />
            <span style={{ width: 18, height: 18, borderRadius: 18, background: '#fff', boxShadow: `0 0 24px ${tints[i][1]}`, marginRight: 18, flexShrink: 0 }} />
            <div style={{ transform: `translateX(${(1 - p) * 70}px)`, whiteSpace: 'nowrap' }}>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: fitText(it.title, 340, 60, 0.68), letterSpacing: '-0.04em', color: '#fff' }}>{it.title}</div>
              {it.sub ? <div style={{ marginTop: 2, fontFamily: BODY, fontWeight: 500, fontSize: fitText(it.sub, 340, 33, 0.55), color: '#C3BEE6' }}>{it.sub}</div> : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- chamada final */

export const webcodeCtaSchema = z.object({
  text: z.string().default('Bora tirar sua|ideia *do papel?*').describe('Até 6 palavras. Destaque com *asteriscos*; "|" quebra a linha'),
  button: z.string().default('Me chama no direct').describe('Texto do botão'),
  tagline: z.string().default('@webcodeff').describe('Linha pequena embaixo do botão; vazio = sem linha'),
  background: z.enum(['marca', 'nenhum']).default('marca').describe('marca = tela cheia escura; nenhum = por cima do vídeo'),
});

/** Fechamento: o símbolo gira e puxa a frase, o botão se acende e recebe o clique. */
export const WebcodeCta: React.FC<z.infer<typeof webcodeCtaSchema> & BaseMotionProps> = ({ text, button, tagline, background, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const full = background === 'marca';
  const out = exit(frame, durationInFrames, 9);
  const lines = parseRich(text).map(mergeEm);
  const longest = Math.max(...lines.map((l) => l.map((w) => w.text).join('').length));
  const size = Math.min(128, (width * 0.88) / (longest * 0.62));
  const sym = enter(frame, fps, 0, 'bouncy');
  const btn = enter(frame, fps, 16, 'bouncy');
  const CLICK = Math.max(38, Math.round(durationInFrames * 0.52));
  const move = interpolate(frame, [CLICK - 16, CLICK - 2], [0, 1], { ...clamp01, easing: ease.inOut });
  const press = interpolate(frame, [CLICK - 2, CLICK + 1, CLICK + 7], [0, 1, 0], clamp01);
  const ring = interpolate(frame, [CLICK, CLICK + 20], [0, 1], { ...clamp01, easing: ease.out });
  return (
    <AbsoluteFill style={{ opacity: 1 - out, overflow: 'hidden' }}>
      {full ? (
        <AbsoluteFill style={{ opacity: Math.min(1, frame / 6) }}>
          <NeonBackdrop horizon={0.74} />
        </AbsoluteFill>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: height * (full ? 0.43 : 0.5), transform: `translateY(-50%) scale(${1 + out * 0.1})`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <WebCodeSymbol size={340} volume glow={26} rotate={(1 - sym) * -220 + frame * 0.6} pulse={(frame / 36) % 1} style={{ transform: `scale(${sym})` }} />
        <div style={{ marginTop: 40, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.12, letterSpacing: '-0.045em', color: '#fff', filter: full ? undefined : 'drop-shadow(0 8px 24px rgba(0,0,0,0.75))' }}>
          {lines.map((l, i) => {
            const p = enter(frame, fps, 6 + i * 4, 'smooth');
            return (
              // A folga embaixo evita cortar a perna do "p" e do "g".
              <div key={i} style={{ overflow: 'hidden', padding: '0 0.08em 0.14em', marginBottom: '-0.14em', whiteSpace: 'pre' }}>
                <div style={{ transform: `translateY(${(1 - p) * 115}%) rotate(${(1 - p) * 5}deg)`, transformOrigin: '0 100%' }}>
                  {l.map((w, k) => (
                    <span key={k} style={w.em ? { ...clipText, padding: '0 0.06em 0.12em 0' } : undefined}>
                      {w.text}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ position: 'relative', marginTop: 62, transform: `scale(${btn * (1 - press * 0.07)})` }}>
          {ring > 0 && ring < 1 ? <div style={{ position: 'absolute', inset: -90 * ring, borderRadius: 200, border: `${10 * (1 - ring)}px solid ${W.magenta}`, opacity: 1 - ring }} /> : null}
          <div style={{ position: 'absolute', inset: -7, borderRadius: 99, background: `conic-gradient(from ${frame * 6}deg, #fff, ${W.cyan}, ${W.violet}, ${W.magenta}, #fff)`, boxShadow: `0 0 ${70 + Math.sin(frame / 8) * 20}px ${alpha(W.violet, 0.9)}` }} />
          <div style={{ position: 'relative', padding: '36px 68px', borderRadius: 99, background: 'linear-gradient(100deg, #0B6BFF, #5B2BFF 45%, #B01FE0)', color: '#fff', fontFamily: BODY, fontWeight: 900, fontSize: fitText(button, 660, 56, 0.58), whiteSpace: 'nowrap' }}>{button}</div>
          <svg width={88} height={88} viewBox="0 0 24 24" style={{ position: 'absolute', right: 30 - (1 - move) * 260, bottom: -46 - (1 - move) * 320, opacity: interpolate(frame, [CLICK - 16, CLICK - 11], [0, 1], clamp01), transform: `scale(${1 - press * 0.2})`, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.6))' }}>
            <path d="M4 2l16 9.5-7 1.7L9.5 20z" fill="#fff" stroke="#17142B" strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        </div>
        {tagline ? <div style={{ marginTop: 44, fontFamily: TECH, fontWeight: 700, fontSize: 46, color: '#D3CEF2', opacity: draw(frame, 26, 12), textShadow: '0 2px 18px rgba(0,0,0,0.8)' }}>{tagline}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- cenário circuito */

export const sceneWebcodeCircuitSchema = z.object({
  ...sceneFields,
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});

const CELL = 60;
/** Trilhas de placa, em tela de 1080 x 1920: saem da borda, dobram em 45° e entram por trás do vídeo. */
const TRACES = Array.from({ length: 34 }, (_, i) => {
  const r = (k: string) => random(`trilha-${k}-${i}`);
  const fromRight = i % 2 === 1;
  const dir = fromRight ? -1 : 1;
  const x0 = fromRight ? 1080 : 0;
  const y0 = 70 + Math.floor(i / 2) * 112;
  const run = (1 + Math.floor(r('a') * 3)) * CELL;
  const bend = (1 + Math.floor(r('b') * 2)) * CELL;
  const drop = r('d') > 0.5 ? bend : -bend;
  const tail = CELL * (1 + Math.floor(r('e') * 4));
  return {
    d: `M${x0} ${y0}h${dir * run}l${dir * bend} ${drop}h${dir * tail}`,
    x: x0 + dir * (run + bend + tail),
    y: y0 + drop,
    color: [W.cyan, W.blue, W.violet, W.magenta][Math.floor(r('c') * 4)],
    phase: r('p'),
  };
});

export const SceneWebcodeCircuit: React.FC<z.infer<typeof sceneWebcodeCircuitSchema> & BaseMotionProps> = ({ speed }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = draw(frame, 0, 24);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <NeonBackdrop speed={speed} floor={false} />
      <svg width={width} height={height} viewBox="0 0 1080 1920" style={{ position: 'absolute' }}>
        {TRACES.map((t, i) => {
          const life = ((frame * speed) / 62 + t.phase) % 1;
          // O nó acende quando o pulso chega nele.
          const arrive = Math.max(0, 1 - Math.abs(life - 0.94) * 12);
          return (
            <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={t.d} pathLength={1} stroke={t.color} strokeWidth={5} opacity={0.5} strokeDasharray={`${p} 2`} />
              <path d={t.d} pathLength={1} stroke={t.color} strokeWidth={20} opacity={0.35} strokeDasharray="0.16 3" strokeDashoffset={0.1 - life * 1.1} />
              <path d={t.d} pathLength={1} stroke="#fff" strokeWidth={8} strokeDasharray="0.14 3" strokeDashoffset={0.1 - life * 1.1} />
              <circle cx={t.x} cy={t.y} r={(13 + arrive * 9) * p} fill={arrive > 0.3 ? '#fff' : W.bg} stroke={t.color} strokeWidth={6} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: width / 2, top: height * 0.55, width: width * 1.1, height: height * 0.7, transform: 'translate(-50%,-50%)', background: `radial-gradient(ellipse 50% 50%, ${alpha(W.violet, 0.5)}, transparent)` }} />
      <TopShade strength={0.6} />
    </AbsoluteFill>
  );
};
