import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { FRAMES, sceneFields } from '../scenes/base';
import { fitText } from '../ad/base';
import { fontFamily } from '../type/fonts';
import { isSpace, longestWord, mergeEm, parseRich } from '../type/rich';
import { BOLHA_MOODS, BOLHA_RATIO, Bolha } from './Bolha';
import { BubbleField, Burst, SoapBubble } from './bubbles';
import { BUBBLY as C } from './colors';

const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');
export const FILM = `linear-gradient(100deg, ${C.primary}, ${C.violet} 40%, ${C.rose} 78%, ${C.pink})`;
export const glass: React.CSSProperties = {
  background: 'linear-gradient(160deg, #FFFFFF, #F3EFFF)',
  border: '3px solid rgba(255,255,255,0.95)',
  boxShadow: '0 40px 90px rgba(40,24,110,0.38), inset 0 -10px 30px rgba(185,166,255,0.28)',
};

/** Luzes da paleta se movendo devagar atrás de tudo. */
export const BubblyBackdrop: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const blobs: [string, number, number, number][] = night
    ? [[C.primary, 20, 22, 0.75], [C.rose, 88, 48, 0.45], [C.violet, 35, 88, 0.6]]
    : [[C.lilac, 14, 16, 0.85], [C.pink, 92, 42, 0.6], [C.violet, 30, 94, 0.55]];
  return (
    <AbsoluteFill
      style={{
        background: [
          ...blobs.map(([c, x, y, a], i) => {
            const hex = Math.round(a * 255).toString(16).padStart(2, '0');
            return `radial-gradient(ellipse 75% 42% at ${x + Math.sin(s * 0.9 + i * 2) * 12}% ${y + Math.cos(s * 0.7 + i) * 7}%, ${c}${hex}, transparent)`;
          }),
          night ? C.night : C.bg,
        ].join(','),
      }}
    />
  );
};

/* ------------------------------------------------------------------ logo */

export const bubblyLogoSchema = z.object({
  background: z.enum(['marca', 'nenhum']).default('marca').describe('marca = tela cheia lavanda; nenhum = logo por cima do vídeo'),
  tagline: z.string().default('sua agenda com carinho').describe('Frase embaixo do nome; vazio = sem frase'),
  color: z.enum(['branco', 'roxo']).default('branco').describe('Sem o fundo da marca: branco = sobre o vídeo; roxo = sobre fundo claro'),
});

/** Nome "bubbly" com as duas bolhinhas, letra por letra. */
const Wordmark: React.FC<{ size: number; delay: number; light?: boolean }> = ({ size, delay, light }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = (i: number) => enter(frame, fps, delay + 18 + i * 5, 'bouncy');
  const bob = (i: number) => Math.sin(frame / 14 + i * 2) * size * 0.025;
  return (
    <div style={{ position: 'relative', fontFamily: BRAND, fontWeight: 900, fontSize: size, lineHeight: 1.15, letterSpacing: '-0.03em', whiteSpace: 'nowrap', color: light ? '#fff' : C.primary, filter: light ? 'drop-shadow(0 10px 26px rgba(59,34,184,0.75))' : undefined }}>
      {[...'bubbly'].map((ch, i) => {
        const p = enter(frame, fps, delay + i * 2.5, 'bouncy');
        // Achata ao chegar e estica de volta, como gelatina.
        const squash = Math.sin(Math.min(1, Math.max(0, (frame - delay - i * 2.5) / 16)) * Math.PI * 2) * 0.12;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: Math.min(1, p * 2),
              transformOrigin: '50% 85%',
              transform: `translateY(${(1 - p) * size * 0.9}px) scale(${1 - squash}, ${1 + squash}) rotate(${(1 - p) * (i % 2 ? 20 : -20)}deg)`,
            }}
          >
            {ch}
          </span>
        );
      })}
      {[
        { x: 0.12, y: 0.02, d: 0.24, c: light ? '#fff' : C.lilac },
        { x: -0.06, y: 0.3, d: 0.15, c: C.pink },
      ].map((b, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            right: -size * (b.x + b.d),
            top: size * b.y + bob(i) + (1 - dot(i)) * size * 0.5,
            width: size * b.d,
            height: size * b.d,
            boxSizing: 'border-box',
            borderRadius: '50%',
            border: `${size * 0.036}px solid ${b.c}`,
            transform: `scale(${dot(i)})`,
          }}
        />
      ))}
    </div>
  );
};

/**
 * "Revelação", a mesma abertura do app: a bolha de sabão cresce na tela roxa, estoura, a Bolha sai de dentro
 * e o fundo claro se abre a partir dela.
 */
export const BubblyLogo: React.FC<z.infer<typeof bubblyLogoSchema> & BaseMotionProps> = ({ background, tagline, color, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const POP = Math.round(fps * 0.6);
  const full = background === 'marca';
  const onLight = full || color === 'roxo';
  const out = exit(frame, durationInFrames, 9);
  const cy = height * (full ? 0.41 : 0.36);
  const size = 480;
  const grow = enter(frame, fps, 0, 'smooth');
  // Treme cada vez mais até estourar.
  const tremor = interpolate(frame, [POP * 0.55, POP], [0, 1], clamp01) * Math.sin(frame * 2.4) * 0.05;
  const open = interpolate(frame, [POP - 1, POP + 16], [0, 1], { ...clamp01, easing: ease.inOut });
  const born = enter(frame, fps, POP, 'bouncy');
  const tag = interpolate(frame, [POP + 24, POP + 36], [0, 1], { ...clamp01, easing: ease.out });
  return (
    <AbsoluteFill style={{ opacity: 1 - out, overflow: 'hidden' }}>
      {full ? (
        <>
          <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 41%, ${C.violet}, ${C.primary} 48%, ${C.eye})`, opacity: Math.min(1, frame / 5) }} />
          <AbsoluteFill style={{ clipPath: `circle(${open * Math.hypot(width, height) * 0.7}px at 50% ${cy}px)` }}>
            <BubblyBackdrop />
            <BubbleField count={14} seed="logo" max={150} />
          </AbsoluteFill>
        </>
      ) : null}
      <div style={{ position: 'absolute', left: '50%', top: cy, transform: `scale(${1 + out * 0.12})` }}>
        {frame < POP ? (
          <SoapBubble
            size={size * 1.1}
            spin={frame * 7}
            style={{ position: 'absolute', left: -size * 0.55, top: -size * 0.55, transform: `scale(${grow + tremor}, ${grow - tremor})` }}
          />
        ) : null}
        <Burst p={(frame - POP) / 24} radius={size * 0.5} drops={26} />
        {frame >= POP ? (
          <div
            style={{
              position: 'absolute',
              left: -size / 2,
              top: (-size * BOLHA_RATIO) / 2 + Math.sin(frame / 15) * 9,
              transformOrigin: '50% 70%',
              transform: `scale(${0.35 + born * 0.65}, ${0.35 + born * 0.65 + (1 - born) * 0.25}) rotate(${Math.sin(frame / 22) * 2.5}deg)`,
            }}
          >
            <Bolha size={size} mood={frame < POP + 15 || frame > durationInFrames - 22 ? 'feliz' : 'normal'} wobble={1 + (1 - Math.min(1, born)) * 4} />
          </div>
        ) : null}
        <div style={{ position: 'absolute', top: size * 0.5, left: 0, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Wordmark size={214} delay={POP + 5} light={!onLight} />
          {tagline ? (
            <div
              style={{
                marginTop: 14,
                fontFamily: BODY,
                fontWeight: 700,
                fontSize: fitText(tagline, width * 0.84, 54, 0.56),
                whiteSpace: 'nowrap',
                color: onLight ? C.muted : '#fff',
                textShadow: onLight ? undefined : '0 4px 22px rgba(23,20,43,0.8)',
                opacity: tag,
                transform: `translateY(${(1 - tag) * 26}px)`,
              }}
            >
              {tagline}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- mascote */

export const bubblyMascotSchema = z.object({
  text: z.string().default('').describe('O que a Bolha fala no balão; vazio = só a mascote'),
  mood: z.enum(BOLHA_MOODS).default('normal').describe('Humor; combine com o sentimento da fala'),
  entrance: z.enum(['pulo', 'espiar', 'estouro']).default('pulo').describe('pulo = cai e quica; espiar = surge da beirada; estouro = nasce de uma bolha de sabão'),
  side: z.enum(['left', 'right']).default('left'),
  y: z.number().min(0).max(1).default(0.66).describe('Altura na tela (0 = topo, 1 = base)'),
  size: z.number().min(0.4).max(2).default(1).describe('Tamanho (1 = normal)'),
});

export const BubblyMascot: React.FC<z.infer<typeof bubblyMascotSchema> & BaseMotionProps> = ({ text, mood, entrance, side, y, size, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const px = 330 * size;
  const h = px * BOLHA_RATIO;
  const dir = side === 'left' ? -1 : 1;
  const POP = Math.round(fps * 0.4);
  const start = entrance === 'estouro' ? POP : 0;
  const p = enter(frame, fps, start, entrance === 'espiar' ? 'smooth' : 'bouncy');
  const out = exit(frame, durationInFrames, 8);
  const land = Math.min(1, Math.max(0, (frame - start - 6) / 16));
  const squash = entrance === 'pulo' ? Math.sin(land * Math.PI * 3) * (1 - land) * 0.22 : 0;
  const edge = entrance === 'espiar';
  const cx = edge ? (side === 'left' ? px * 0.26 : width - px * 0.26) : side === 'left' ? px / 2 + 50 : width - px / 2 - 50;
  const move = {
    pulo: { x: 0, y: (1 - p) * -520, s: 1, r: (1 - p) * 30 * dir },
    espiar: { x: (1 - p) * px * dir, y: 0, s: 1, r: -dir * (16 + Math.sin(frame / 16) * 4) },
    estouro: { x: 0, y: 0, s: frame < POP ? 0 : 0.3 + p * 0.7, r: 0 },
  }[entrance];
  const talkFrom = start + 10;
  const balloon = enter(frame, fps, talkFrom, 'bouncy');
  const chars = Math.max(0, Math.floor((frame - talkFrom - 3) * 1.3));
  const speaking = text.length > 0 && chars > 0 && chars < text.length;
  // O balão ocupa o que sobra ao lado dela, com 50 px de margem.
  const gap = cx + -dir * (px * 0.5 + 34);
  const room = side === 'left' ? width - 50 - gap : gap - 50;
  const font = Math.min(58, fitText(text, room * 2.5, 58, 0.6));
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: cx, top: height * y }}>
        {entrance === 'estouro' ? (
          <>
            {frame < POP ? (
              <SoapBubble size={px * 1.1} spin={frame * 9} style={{ position: 'absolute', left: -px * 0.55, top: -px * 0.55, transform: `scale(${enter(frame, fps, 0, 'smooth') * 1.2})` }} />
            ) : null}
            <Burst p={(frame - POP) / 20} radius={px * 0.5} />
          </>
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: -px / 2,
            top: -h / 2,
            transformOrigin: '50% 95%',
            transform: `translate(${move.x}px, ${move.y + Math.sin(frame / 13) * 7 + out * 40}px) rotate(${move.r}deg) scale(${move.s * (1 + squash)}, ${move.s * (1 - squash)})`,
          }}
        >
          <Bolha size={px} mood={mood} look={[-dir * 9 * Math.min(1, balloon), 0]} talking={speaking} wobble={1.2 + Math.abs(squash) * 14} />
        </div>
      </div>
      {text ? (
        <div
          style={{
            ...glass,
            position: 'absolute',
            top: height * y,
            ...(side === 'left' ? { left: gap } : { right: width - gap }),
            maxWidth: room,
            boxSizing: 'border-box',
            padding: '30px 40px 34px',
            borderRadius: 52,
            color: C.ink,
            fontFamily: BODY,
            fontWeight: 700,
            fontSize: font,
            lineHeight: 1.18,
            opacity: Math.min(1, balloon * 2),
            transformOrigin: side === 'left' ? '0% 60%' : '100% 60%',
            transform: `translateY(-60%) scale(${balloon})`,
          }}
        >
          {/* Duas bolinhas no lugar do bico: quem fala é uma bolha */}
          {[34, 18].map((d, i) => (
            <span key={d} style={{ position: 'absolute', width: d, height: d, borderRadius: 99, background: '#fff', bottom: -14 - i * 22, [side]: 16 - i * 22 }} />
          ))}
          {/* O texto inteiro reserva o espaço; o que ainda não foi dito fica invisível */}
          <span>{text.slice(0, chars)}</span>
          <span style={{ opacity: 0 }}>{text.slice(chars)}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- agenda */

export const bubblyAgendaSchema = z.object({
  title: z.string().default('Hoje'),
  badge: z.string().default('agenda do dia').describe('Texto curto ao lado do título'),
  appointments: z
    .array(z.object({ time: z.string(), name: z.string(), service: z.string() }))
    .min(1)
    .max(4)
    .describe('Horários, de cima para baixo. Use nomes fictícios'),
  status: z.string().default('Confirmado').describe('Selo que aparece em cada horário'),
  stagger: z.number().default(0.45).describe('Segundos entre um horário e outro; acompanhe a fala'),
});

/** Cartão de agendamento do app (bloco de hora roxo, nome, serviço e selo), com a Bolha espiando por cima. */
export const BubblyAgenda: React.FC<z.infer<typeof bubblyAgendaSchema> & BaseMotionProps> = ({ title, badge, appointments, status, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const at = (i: number) => 9 + i * stagger * fps;
  const done = at(appointments.length - 1) + 16;
  const peek = enter(frame, fps, 8, 'bouncy');
  const active = Math.min(appointments.length - 1, Math.max(0, Math.floor((frame - 9) / (stagger * fps))));
  const cardH = 190 + appointments.length * 178;
  return (
    <AbsoluteFill style={{ perspective: 1800, opacity: 1 - out }}>
      <div
        style={{
          position: 'absolute',
          left: 70,
          right: 70,
          top: (height - cardH) / 2 + 40,
          transformStyle: 'preserve-3d',
          transform: `translateY(${(1 - p) * 420 - out * 60}px) rotateX(${(1 - p) * 38 + Math.sin(frame / 34) * 2}deg) rotateY(${(1 - p) * -18 + Math.sin(frame / 27) * 3.5}deg)`,
        }}
      >
        <div style={{ position: 'absolute', right: 70, top: -212 + (1 - peek) * 230, transform: `rotate(${Math.sin(frame / 20) * 4}deg)` }}>
          <Bolha size={270} mood={frame > done ? 'feliz' : 'normal'} look={[-6, 4 + active * 2]} />
        </div>
        <div style={{ ...glass, position: 'relative', height: cardH, boxSizing: 'border-box', borderRadius: 60, padding: '42px 38px', fontFamily: BODY, color: C.ink }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 82, marginBottom: 24, padding: '0 10px' }}>
            <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 70, letterSpacing: '-0.03em' }}>{title}</span>
            {badge ? <span style={{ padding: '10px 26px', borderRadius: 99, background: C.soft, color: '#5535E6', fontWeight: 700, fontSize: 32 }}>{badge}</span> : null}
          </div>
          {appointments.map((a, i) => {
            const row = enter(frame, fps, at(i), 'snappy');
            const ok = enter(frame, fps, at(i) + 9, 'bouncy');
            return (
              <div
                key={i}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 26,
                  height: 158,
                  marginBottom: 20,
                  boxSizing: 'border-box',
                  padding: 18,
                  borderRadius: 38,
                  background: '#fff',
                  border: `3px solid ${C.line}`,
                  boxShadow: `0 ${18 * row}px ${36 * row}px rgba(40,24,110,0.12)`,
                  opacity: Math.min(1, row * 1.6),
                  transform: `translateX(${(1 - row) * 260}px) scale(${0.9 + row * 0.1})`,
                }}
              >
                <div style={{ width: 168, height: 118, borderRadius: 28, background: `linear-gradient(150deg, ${C.violet}, ${C.primary})`, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: 50, flexShrink: 0 }}>
                  {a.time}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: fitText(a.name, 340, 46, 0.6), whiteSpace: 'nowrap' }}>{a.name}</div>
                  <div style={{ fontWeight: 500, fontSize: fitText(a.service, 340, 34, 0.55), color: C.muted, whiteSpace: 'nowrap' }}>{a.service}</div>
                </div>
                {status ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 22px 13px 16px', borderRadius: 99, background: C.okBg, color: C.ok, fontWeight: 700, fontSize: fitText(status, 190, 30, 0.6), whiteSpace: 'nowrap', transform: `scale(${ok})` }}>
                    <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - interpolate(frame - at(i) - 11, [0, 8], [0, 1], clamp01)} />
                    </svg>
                    {status}
                  </div>
                ) : null}
              </div>
            );
          })}
          {/* Brilho que atravessa o cartão quando a agenda fecha */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 58, overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                top: -100,
                bottom: -100,
                width: 190,
                left: `${interpolate(frame, [done, done + 20], [-40, 130], clamp01)}%`,
                transform: 'rotate(18deg)',
                background: 'linear-gradient(90deg, transparent, rgba(255,143,177,0.35), rgba(255,255,255,0.9), rgba(185,166,255,0.4), transparent)',
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- título */

export const bubblyTitleSchema = z.object({
  text: z.string().describe('Até 5 palavras. Marque o destaque com *asteriscos*; "|" quebra a linha'),
  color: z.enum(['branco', 'roxo']).default('branco').describe('branco = sobre o vídeo; roxo = sobre fundo claro, como o cenário da Bubbly'),
  y: z.number().min(0).max(1).default(0.24).describe('Altura na tela (0 = topo, 1 = base)'),
});

/** Título que incha letra por letra; o destaque ganha uma pílula furta-cor e solta bolhas. */
export const BubblyTitle: React.FC<z.infer<typeof bubblyTitleSchema> & BaseMotionProps> = ({ text, color, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 7);
  const lines = parseRich(text).map(mergeEm);
  const longest = Math.max(longestWord(lines), ...lines.map((l) => (l.map((w) => w.text).join('').length <= 14 ? l.map((w) => w.text).join('').length : 14)));
  const size = Math.min(168, (width * 0.86) / (longest * 0.62));
  let n = 0;
  const letters = (value: string) =>
    [...value].map((ch, i) => {
      const p = enter(frame, fps, n++ * 1.1, 'bouncy');
      return (
        <span key={i} style={{ display: 'inline-block', opacity: Math.min(1, p * 2), transformOrigin: '50% 90%', whiteSpace: 'pre', transform: `translateY(${(1 - p) * size * 0.5}px) scale(${0.4 + p * 0.6}, ${p})` }}>
          {ch}
        </span>
      );
    });
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div
        style={{
          position: 'absolute',
          left: '4%',
          right: '4%',
          top: height * y,
          transform: `translateY(-50%) scale(${1 - out * 0.08})`,
          textAlign: 'center',
          fontFamily: BRAND,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.22,
          letterSpacing: '-0.03em',
          color: color === 'roxo' ? C.ink : '#fff',
          // Sombra do bloco todo: por letra, a de uma sujaria a vizinha.
          filter: color === 'roxo' ? undefined : 'drop-shadow(0 8px 22px rgba(23,17,64,0.65))',
        }}
      >
        {lines.map((l, li) => (
          <div key={li}>
            {l.map((w, wi) => {
              if (isSpace(w)) return <span key={wi}> </span>;
              if (!w.em) return <span key={wi} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{letters(w.text)}</span>;
              const first = n;
              const fill = enter(frame, fps, first * 1.1 + 2, 'bouncy');
              return (
                <span key={wi} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', color: '#fff', padding: '0 0.2em' }}>
                  <span
                    style={{
                      position: 'absolute',
                      inset: '0.04em 0 0',
                      borderRadius: 999,
                      background: FILM,
                      boxShadow: '0 18px 50px rgba(109,74,255,0.5), inset 0 8px 14px rgba(255,255,255,0.45), inset 0 -10px 18px rgba(59,34,184,0.35)',
                      transform: `scale(${fill}, ${0.5 + fill * 0.5}) rotate(${Math.sin(frame / 18) * 0.8}deg)`,
                    }}
                  />
                  {Array.from({ length: 5 }, (_, i) => {
                    const life = ((frame - first) / 34 + i * 0.23) % 1;
                    return frame < first + 6 ? null : (
                      <SoapBubble
                        key={i}
                        size={size * (0.16 + (i % 3) * 0.09)}
                        style={{ position: 'absolute', left: `${12 + i * 19}%`, top: -life * size * 0.95, opacity: Math.sin(life * Math.PI) }}
                      />
                    );
                  })}
                  <span style={{ position: 'relative' }}>{letters(w.text)}</span>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- cenário */

export const sceneBubblySchema = z.object({
  ...sceneFields,
  theme: z.enum(['claro', 'noite']).default('claro').describe('claro = lavanda do app (use título roxo); noite = roxo profundo (use título branco)'),
  mascot: z.boolean().default(true).describe('A Bolha espia por cima do seu vídeo (só em cartão e metade). Com ela, use título de uma linha, em y 0.1'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});
type SceneProps = z.infer<typeof sceneBubblySchema> & BaseMotionProps;

export const SceneBubbly: React.FC<SceneProps> = ({ theme, speed }) => (
  <AbsoluteFill style={{ overflow: 'hidden' }}>
    <BubblyBackdrop night={theme === 'noite'} />
    <BubbleField count={26} seed="cenario" max={260} speed={speed} opacity={theme === 'noite' ? 0.75 : 1} />
  </AbsoluteFill>
);

/** Na frente do vídeo: a Bolha apoiada na borda de cima e poucas bolhas passando pelos cantos. */
export const SceneBubblyFront: React.FC<SceneProps> = ({ video, mascot, speed, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = enter(frame, fps, 12, 'bouncy') * (1 - exit(frame, durationInFrames, 8));
  const f = FRAMES[video];
  const size = 250;
  const top = height * f.y;
  const glance = Math.sin(frame / 24) * 9;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {mascot && (video === 'cartao' || video === 'metade') ? (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 4, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: width * 0.66, bottom: -size * 0.22 - (1 - p) * size, transform: `rotate(${Math.sin(frame / 19) * 3}deg)` }}>
              <Bolha size={size} look={[glance, 5]} />
            </div>
          </div>
          {[0.06, 0.72].map((x) => (
            <span
              key={x}
              style={{
                position: 'absolute',
                left: width * 0.66 + size * x,
                top: top - 18,
                width: size * 0.22,
                height: 40,
                borderRadius: 99,
                background: `linear-gradient(180deg, #fff, ${C.lilac})`,
                boxShadow: '0 8px 16px rgba(59,34,184,0.35)',
                transform: `scale(${Math.max(0, p)})`,
              }}
            />
          ))}
        </>
      ) : null}
      {[0.02, 0.9].map((x, i) => {
        const life = ((frame * speed) / 130 + i * 0.5) % 1;
        return <SoapBubble key={x} size={130 + i * 50} spin={frame} style={{ position: 'absolute', left: width * x - 50, top: height * (1.05 - life * 1.25), opacity: 0.9 }} />;
      })}
    </AbsoluteFill>
  );
};
