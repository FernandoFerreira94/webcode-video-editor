import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { alpha } from '../scenes/base';
import { AdPanel, draw, fitText } from './base';

const mediaUrl = (s: string) => (/^https?:/.test(s) ? s : staticFile(s));

// ---------- comparativo ----------

export const adCompareSchema = z.object({
  title: z.string().default('Comparativo').describe('Assunto do comparativo, no alto do card'),
  name: z.string().default('versão').describe('Palavra acima do número grande, ex: "versão"'),
  before: z.string().default('1').describe('Como era (texto curto)'),
  after: z.string().default('2').describe('Como ficou (texto curto)'),
  rows: z
    .array(z.object({ label: z.string(), from: z.number().min(0).max(100), to: z.number().min(0).max(100) }))
    .min(1)
    .max(3)
    .describe('De 1 a 3 medidas de 0 a 100. Use só números que você consegue comprovar'),
  unit: z.string().default(''),
});

/** Antes e depois: o número grande troca no meio e as barras sobem para o valor novo. */
export const AdCompare: React.FC<z.infer<typeof adCompareSchema> & BaseMotionProps> = ({ title, name, before, after, rows, unit, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const turn = Math.round(durationInFrames * 0.4);
  const on = frame >= turn;
  const p = enter(frame, fps, turn, 'snappy');
  const big = on ? after : before;
  return (
    <AdPanel tag={title} status={on ? 'Agora' : 'Antes'} statusOn={on} durationInFrames={durationInFrames}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 48, height: '100%' }}>
        <div style={{ width: 300, color: on ? t.colors.primary : t.colors.muted }}>
          <div style={{ fontFamily: t.fonts.serif, fontStyle: 'italic', fontSize: 52, lineHeight: 1 }}>{name}</div>
          <div
            style={{
              fontWeight: 500,
              fontSize: fitText(big, 300, 230),
              lineHeight: 1.05,
              letterSpacing: -6,
              transformOrigin: 'left center',
              transform: `scale(${on ? interpolate(p, [0, 1], [0.82, 1]) : 1})`,
            }}
          >
            {big}
          </div>
        </div>
        <div style={{ flex: 1, display: 'grid', gap: 30 }}>
          {rows.map((r, i) => {
            const v = r.from * draw(frame, 6 + i * 3, 14) + (r.to - r.from) * enter(frame, fps, turn + i * 3, 'smooth');
            return (
              <div key={i}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, fontSize: 30, fontWeight: 700, color: t.colors.muted }}>
                  <span style={{ flex: 1 }}>{r.label}</span>
                  <span style={{ fontSize: 46, color: t.colors.text, fontVariantNumeric: 'tabular-nums' }}>
                    {v.toLocaleString('pt-BR', { maximumFractionDigits: Number.isInteger(r.from) && Number.isInteger(r.to) ? 0 : 1 })}
                    {unit}
                  </span>
                </div>
                <div style={{ marginTop: 8, height: 8, borderRadius: 9, background: alpha(t.colors.text, 0.12) }}>
                  <div style={{ width: `${v}%`, height: '100%', borderRadius: 9, background: on ? t.colors.primary : t.colors.muted }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdPanel>
  );
};

// ---------- etapa dispensada ----------

/** Desenhos de traço próprios, numa caixa de 200 x 160. */
const ART = {
  gravacao: 'M30 46h104a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12V58a12 12 0 0 1 12-12zM146 74l36-20v58l-36-20M40 66h18',
  camera:
    'M28 52h34l12-18h50l12 18h36a10 10 0 0 1 10 10v66a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10V62a10 10 0 0 1 10-10zM100 64a30 30 0 1 0 0 60 30 30 0 1 0 0-60M100 80a14 14 0 1 0 0 28 14 14 0 1 0 0-28M156 70h8',
  estudio: 'M30 24h58l12 46H18zM59 70v66M36 142l23-26 23 26M140 40a16 16 0 0 1 32 0v34a16 16 0 0 1-32 0zM128 70a28 28 0 0 0 56 0M156 98v40M136 140h40',
  edicao: 'M16 34h70v24H16zM96 34h88v24H96zM16 68h112v24H16zM138 68h46v24h-46zM16 102h46v24H16zM72 102h112v24H72zM112 18v124',
  dinheiro: 'M18 46h164v76H18zM100 62a22 22 0 1 0 0 44 22 22 0 1 0 0-44M36 64v.1M164 104v.1M100 74v20',
  tempo: 'M100 20a62 62 0 1 0 0 124 62 62 0 1 0 0-124M100 46v38l26 16',
} as const;

export const adStepSchema = z.object({
  title: z.string().default('Etapa 1').describe('Nome da etapa, no alto do card'),
  lead: z.string().default('').describe('Começo da frase, em letra fina'),
  accent: z.string().describe('Palavra principal, que é riscada'),
  badge: z.string().default('Não precisa').describe('Selo que aparece quando a palavra é riscada. Vazio = sem risco nem selo'),
  art: z.enum(['nenhum', 'gravacao', 'camera', 'estudio', 'edicao', 'dinheiro', 'tempo']).default('nenhum'),
  src: z.string().default('').describe('Imagem em public/ (ex: "media/foto.jpg"); substitui o desenho'),
});

/** Etapa que deixou de ser necessária: a palavra é riscada e entra o selo. */
export const AdStep: React.FC<z.infer<typeof adStepSchema> & BaseMotionProps> = ({ title, lead, accent, badge, art, src, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const at = Math.round(durationInFrames * 0.5);
  const strike = badge ? draw(frame, at, 8) : 0;
  const seal = badge ? enter(frame, fps, at + 4, 'snappy') : 0;
  const hasArt = Boolean(src) || art !== 'nenhum';
  const width = hasArt ? 520 : 880;
  const side = enter(frame, fps, 4, 'smooth');
  const gone = 1 - strike * 0.55;
  const status = !badge ? undefined : strike ? 'Dispensado' : 'Analisando';
  return (
    <AdPanel tag={title} status={status} statusOn={strike > 0} durationInFrames={durationInFrames}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 32, height: '100%' }}>
        <div style={{ width, flex: 'none' }}>
          <div style={{ fontWeight: 500, fontSize: 42, lineHeight: 1.15, color: t.colors.muted }}>{lead}</div>
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              fontFamily: t.fonts.serif,
              fontStyle: 'italic',
              fontSize: fitText(accent, width, 124, 0.44),
              lineHeight: 1.15,
              color: t.colors.text,
              opacity: gone,
              whiteSpace: 'nowrap',
            }}
          >
            {accent}
            <span
              style={{
                position: 'absolute',
                left: -6,
                right: -6,
                top: '56%',
                height: 7,
                borderRadius: 9,
                background: t.colors.primary,
                transformOrigin: 'left',
                transform: `scaleX(${strike})`,
              }}
            />
          </div>
          <div style={{ height: 62, marginTop: 14 }}>
            {badge ? (
              <span
                style={{
                  display: 'inline-block',
                  padding: '12px 24px',
                  borderRadius: 99,
                  background: t.colors.primary,
                  color: t.colors.bg,
                  fontWeight: 900,
                  fontSize: 30,
                  opacity: Math.min(1, seal),
                  transform: `scale(${interpolate(seal, [0, 1], [0.8, 1])})`,
                  transformOrigin: 'left center',
                }}
              >
                ✓ {badge}
              </span>
            ) : null}
          </div>
        </div>
        {hasArt ? (
          <div
            style={{
              flex: 1,
              opacity: Math.min(1, side) * gone,
              transform: `translateX(${interpolate(side, [0, 1], [50, 0])}px)`,
              filter: `grayscale(${strike})`,
            }}
          >
            {src ? (
              <Img src={mediaUrl(src)} style={{ width: '100%', height: 290, objectFit: 'cover', borderRadius: 20 }} />
            ) : (
              <svg viewBox="0 0 200 160" width="100%" fill="none" stroke={t.colors.text} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                <path d={ART[art as keyof typeof ART]} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, 4, 22)} />
              </svg>
            )}
          </div>
        ) : null}
      </div>
    </AdPanel>
  );
};

// ---------- identidade ----------

export const adIdentitySchema = z.object({
  title: z.string().default('Identidade').describe('Nome no alto do card'),
  lead: z.string().default('Você está vendo o').describe('Texto pequeno antes do nome'),
  accent: z.string().default('clone digital').describe('Nome em destaque'),
  label: z.string().default('Gerado com IA').describe('Etiqueta embaixo do nome'),
  src: z.string().default('').describe('Foto em public/ (ex: "media/foto.jpg")'),
});

/** Cartão de identidade: foto sendo lida e onda da voz. */
export const AdIdentity: React.FC<z.infer<typeof adIdentitySchema> & BaseMotionProps> = ({ title, lead, accent, label, src, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const scan = draw(frame, 4, 24);
  const done = scan >= 1;
  const tag = enter(frame, fps, 24, 'snappy');
  return (
    <AdPanel tag={title} status={done ? 'Confirmada' : 'Lendo'} statusOn={done} durationInFrames={durationInFrames}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 44, height: '100%' }}>
        <div
          style={{
            position: 'relative',
            width: 290,
            height: 290,
            flex: 'none',
            borderRadius: 999,
            overflow: 'hidden',
            background: alpha(t.colors.text, 0.08),
            boxShadow: `0 0 0 5px ${done ? t.colors.primary : alpha(t.colors.text, 0.25)}`,
          }}
        >
          {src ? (
            <Img
              src={mediaUrl(src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 25%',
                filter: `grayscale(${1 - scan}) brightness(${0.5 + scan * 0.5})`,
              }}
            />
          ) : (
            <svg viewBox="0 0 100 100" fill={alpha(t.colors.text, 0.55)}>
              <circle cx="50" cy="40" r="17" />
              <path d="M16 100c0-24 14-36 34-36s34 12 34 36z" />
            </svg>
          )}
          {done ? null : (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${scan * 100}%`,
                height: 6,
                background: t.colors.primary,
                boxShadow: `0 0 30px 8px ${alpha(t.colors.primary, 0.6)}`,
              }}
            />
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 500, fontSize: 36, color: t.colors.muted }}>{lead}</div>
          <div
            style={{
              fontFamily: t.fonts.serif,
              fontStyle: 'italic',
              fontSize: fitText(accent, 560, 104, 0.44),
              lineHeight: 1.2,
              color: t.colors.primary,
              whiteSpace: 'nowrap',
            }}
          >
            {accent}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 70, marginTop: 10 }}>
            {Array.from({ length: 34 }, (_, i) => (
              <div
                key={i}
                style={{
                  width: 8,
                  borderRadius: 9,
                  height: 10 + Math.abs(Math.sin(i * 1.7 + frame * 0.28) * Math.cos(i * 0.6)) * 54,
                  background: i / 34 < scan ? t.colors.primary : alpha(t.colors.text, 0.2),
                }}
              />
            ))}
          </div>
          {label ? <div style={{ marginTop: 14, fontWeight: 700, fontSize: 30, color: t.colors.text, opacity: Math.min(1, tag) }}>{label}</div> : null}
        </div>
      </div>
    </AdPanel>
  );
};

// ---------- pedido para a IA ----------

export const adPromptSchema = z.object({
  title: z.string().default('Novo projeto').describe('Nome no alto do card'),
  text: z.string().describe('Pedido que é digitado'),
  steps: z.array(z.string()).max(4).default(['Roteiro', 'Voz', 'Vídeo', 'Edição']).describe('Etapas que acendem depois do clique'),
});

/** Caixa de pedido: digita, clica no botão e as etapas acendem uma a uma. */
export const AdPrompt: React.FC<z.infer<typeof adPromptSchema> & BaseMotionProps> = ({ title, text, steps, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  // Digita em até 45% do tempo do card, para sobrar tempo de ver as etapas.
  const typing = Math.max(1, Math.min(durationInFrames * 0.45, (text.length / 22) * fps));
  const shown = Math.round(text.length * Math.min(1, Math.max(0, (frame - 5) / typing)));
  const click = Math.round(5 + typing + 3);
  const press = interpolate(frame, [click, click + 3, click + 8], [1, 0.86, 1], clamp01);
  const each = Math.max(4, (durationInFrames * 0.85 - click) / Math.max(1, steps.length));
  const finished = frame > click + each * steps.length;
  const status = frame < click ? undefined : finished ? 'Pronto' : 'Gerando';
  return (
    <AdPanel tag={title} status={status} durationInFrames={durationInFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 44, height: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            padding: '20px 20px 20px 36px',
            borderRadius: 99,
            background: alpha(t.colors.text, 0.08),
            border: `2px solid ${alpha(t.colors.text, 0.16)}`,
          }}
        >
          <div style={{ flex: 1, fontWeight: 500, fontSize: fitText(text, 730, 46, 0.54), color: t.colors.text, whiteSpace: 'nowrap' }}>
            {text.slice(0, shown)}
            <span style={{ color: t.colors.primary, opacity: frame % 16 < 9 && frame < click ? 1 : 0 }}>|</span>
          </div>
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: 99,
              display: 'grid',
              placeItems: 'center',
              background: t.colors.primary,
              transform: `scale(${press})`,
              boxShadow: `0 0 0 ${frame > click ? 10 : 0}px ${alpha(t.colors.primary, 0.22)}`,
            }}
          >
            <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={t.colors.bg} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, steps.length)}, 1fr)`, gap: 18 }}>
          {steps.map((s, i) => {
            const p = draw(frame, click + i * each, each);
            return (
              <div key={i} style={{ fontWeight: 700, fontSize: 32, color: p > 0 ? t.colors.text : t.colors.muted }}>
                <div style={{ height: 8, marginBottom: 16, borderRadius: 9, background: alpha(t.colors.text, 0.14) }}>
                  <div style={{ width: `${p * 100}%`, height: '100%', borderRadius: 9, background: t.colors.primary }} />
                </div>
                {s}
              </div>
            );
          })}
        </div>
      </div>
    </AdPanel>
  );
};

// ---------- botão final ----------

export const adCtaSchema = z.object({
  text: z.string().default('Saiba mais').describe('Texto do botão; repita o que a fala pede'),
  arrows: z.boolean().default(true).describe('Setas apontando para baixo'),
});

/** Botão grande do fim, com setas apontando para o botão do anúncio. */
export const AdCta: React.FC<z.infer<typeof adCtaSchema> & BaseMotionProps> = ({ text, arrows, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const p = enter(frame, fps, 0, 'snappy');
  const out = exit(frame, durationInFrames, 5);
  const beat = 1 + 0.018 * Math.sin((frame / fps) * Math.PI * 2);
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, p) * (1 - out) }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 46%, ${alpha(t.colors.bg, 0.9)} 70%)` }} />
      <div style={{ position: 'absolute', left: 90, right: 90, top: '61%', display: 'grid', justifyItems: 'center', gap: 40 }}>
        <div
          style={{
            width: '100%',
            boxSizing: 'border-box',
            height: 170,
            borderRadius: 99,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
            background: t.colors.primary,
            color: t.colors.bg,
            fontFamily: t.fonts.body,
            fontWeight: 900,
            fontSize: fitText(text, 620, 76),
            letterSpacing: -1,
            whiteSpace: 'nowrap',
            boxShadow: `0 24px 90px ${alpha(t.colors.primary, 0.35)}`,
            transform: `scale(${interpolate(p, [0, 1], [0.86, 1]) * beat})`,
          }}
        >
          {text}
          <svg width={78} height={78} viewBox="0 0 24 24" fill="none" stroke={t.colors.primary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="12" fill={t.colors.bg} stroke="none" />
            <path d="M7 12h10M13 8l4 4-4 4" />
          </svg>
        </div>
        {arrows ? (
          <svg width={110} height={170} viewBox="0 0 60 92" fill="none" stroke={t.colors.primary} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M8 ${12 + i * 26}l22 18 22-18`} opacity={0.25 + 0.75 * Math.max(0, Math.sin((frame / fps) * 5 - i * 0.9))} />
            ))}
          </svg>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- visor da câmera ----------

export const adHudSchema = z.object({
  label: z.string().default('REC').describe('Texto ao lado do ponto, ex: "REC" ou "IA"'),
  info: z.string().default('').describe('Texto pequeno na base, ex: "Vídeo gerado com IA"'),
});

const two = (n: number) => String(Math.floor(n)).padStart(2, '0');

/** Cantos e marcador de gravação por cima do rosto. Abre o vídeo como se fosse uma filmagem. */
export const AdHud: React.FC<z.infer<typeof adHudSchema> & BaseMotionProps> = ({ label, info, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const opacity = draw(frame, 0, 8) * (1 - exit(frame, durationInFrames, 6));
  const s = frame / fps;
  const line = `4px solid ${alpha(t.colors.text, 0.75)}`;
  const corner: React.CSSProperties = { position: 'absolute', width: 70, height: 70 };
  return (
    <AbsoluteFill style={{ opacity, fontFamily: t.fonts.body, fontWeight: 700, fontSize: 30, color: t.colors.text, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
      <div style={{ position: 'absolute', left: 56, right: 56, top: '9%', bottom: '20%' }}>
        <div style={{ ...corner, left: 0, top: 0, borderLeft: line, borderTop: line }} />
        <div style={{ ...corner, right: 0, top: 0, borderRight: line, borderTop: line }} />
        <div style={{ ...corner, left: 0, bottom: 0, borderLeft: line, borderBottom: line }} />
        <div style={{ ...corner, right: 0, bottom: 0, borderRight: line, borderBottom: line }} />
        <div style={{ position: 'absolute', left: 32, top: 28, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ width: 20, height: 20, borderRadius: 99, background: t.colors.primary, opacity: frame % fps < fps / 2 ? 1 : 0.25 }} />
          {label}
          <span style={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums', opacity: 0.8 }}>
            00:{two(s)}:{two((s % 1) * 100)}
          </span>
        </div>
        {info ? <div style={{ position: 'absolute', left: 32, bottom: 28, fontWeight: 500, opacity: 0.85 }}>{info}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
