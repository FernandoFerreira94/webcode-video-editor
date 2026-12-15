import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { draw, fitText } from '../ad/base';
import { TopShade, alpha, sceneFields } from '../scenes/base';
import { fontFamily } from '../type/fonts';
import { isSpace, longestWord, mergeEm, parseRich } from '../type/rich';
import { NEON, WEBCODE as W } from './colors';
import { NeonC, WebCodeSymbol } from './Symbol';

const DISPLAY = fontFamily('montserrat');
const TECH = fontFamily('grotesk');
const BODY = fontFamily('inter');

/** Fundo da marca: luzes azul e magenta, chão em perspectiva correndo e poeira de luz. */
const NeonBackdrop: React.FC<{ speed?: number; horizon?: number }> = ({ speed = 1, horizon = 0.62 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = (frame / fps) * speed;
  const cell = 150;
  return (
    <AbsoluteFill style={{ background: W.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 80% 38% at ${22 + Math.sin(s * 0.8) * 12}% ${horizon * 100}%, ${alpha(W.blue, 0.6)}, transparent)`,
            `radial-gradient(ellipse 75% 36% at ${82 + Math.cos(s * 0.7) * 10}% ${horizon * 100 - 8}%, ${alpha(W.magenta, 0.4)}, transparent)`,
            `radial-gradient(ellipse 90% 40% at 50% ${8 + Math.sin(s) * 4}%, ${alpha(W.violet, 0.4)}, transparent)`,
          ].join(','),
        }}
      />
      <div style={{ position: 'absolute', left: 0, right: 0, top: `${horizon * 100}%`, bottom: 0, perspective: 520, perspectiveOrigin: '50% 0%', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: -width * 1.5,
            right: -width * 1.5,
            top: 0,
            height: height * 1.6,
            transformOrigin: '50% 0%',
            transform: 'rotateX(72deg)',
            backgroundImage: `linear-gradient(${alpha('#9A6BFF', 0.85)} 4px, transparent 4px), linear-gradient(90deg, ${alpha('#5C7BFF', 0.85)} 4px, transparent 4px)`,
            backgroundSize: `${cell}px ${cell}px`,
            backgroundPosition: `${width * 2 - cell / 2}px ${(s * 260) % cell}px`,
          }}
        />
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${W.bg} 0%, transparent 30%, transparent 60%, ${alpha(W.bg, 0.85)} 100%)` }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: `${horizon * 100}%`, height: 4, background: `linear-gradient(90deg, transparent, ${W.cyan}, ${W.magenta}, transparent)`, boxShadow: `0 0 40px 8px ${alpha(W.violet, 0.8)}` }} />
      {Array.from({ length: 46 }, (_, i) => {
        const size = 3 + random(`po-s${i}`) * 7;
        const y = (random(`po-y${i}`) * 1.1 - (s * (0.02 + size * 0.006)) % 1.1 + 1.1) % 1.1;
        return (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: `${random(`po-x${i}`) * 100}%`,
              top: `${y * 100 - 5}%`,
              width: size,
              height: size,
              borderRadius: 9,
              background: i % 3 ? '#B9C6FF' : W.magenta,
              opacity: 0.25 + 0.6 * Math.abs(Math.sin(s * 1.6 + i)),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ logo */

export const webcodeLogoSchema = z.object({
  background: z.enum(['marca', 'nenhum']).default('marca').describe('marca = tela cheia escura; nenhum = logo por cima do vídeo'),
  tagline: z.string().default('web · mobile · automações com IA').describe('Frase digitada embaixo do nome; vazio = sem frase'),
});

/** Os nós chegam em espiral, se ligam pelas hastes e, no encaixe, uma onda de luz revela o nome. */
export const WebcodeLogo: React.FC<z.infer<typeof webcodeLogoSchema> & BaseMotionProps> = ({ background, tagline, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const full = background === 'marca';
  const LOCK = Math.round(fps * 0.85);
  const out = exit(frame, durationInFrames, 9);
  const nodesAt = (f: number) => Array.from({ length: 6 }, (_, i) => interpolate(f - i * 2, [0, 19], [0, 1], { ...clamp01, easing: ease.expoOut }));
  const hit = enter(frame, fps, LOCK, 'bouncy');
  const wave = interpolate(frame, [LOCK, LOCK + 18], [0, 1], { ...clamp01, easing: ease.out });
  const spin = interpolate(frame, [0, LOCK + 6], [-200, 0], { ...clamp01, easing: ease.out }) + Math.max(0, frame - LOCK - 6) * 0.22;
  const F = 178;
  const word = (value: string, from: number) =>
    [...value].map((ch, i) => {
      const p = enter(frame, fps, LOCK + 3 + (from + i) * 2, 'snappy');
      return (
        <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: F * 0.06, marginBottom: -F * 0.06 }}>
          <span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 110}%)`, filter: p < 0.97 ? `blur(${(1 - p) * 14}px)` : undefined }}>{ch}</span>
        </span>
      );
    });
  const typed = Math.max(0, Math.floor((frame - LOCK - 22) * 1.5));
  const sweep = interpolate(frame, [LOCK + 26, LOCK + 48], [-20, 120], clamp01);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, overflow: 'hidden' }}>
      {full ? (
        <AbsoluteFill style={{ opacity: Math.min(1, frame / 6) }}>
          <NeonBackdrop horizon={0.7} />
        </AbsoluteFill>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: height * (full ? 0.42 : 0.36), transform: `translateY(-50%) scale(${1 + out * 0.15})`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 500, height: 500 }}>
          {wave > 0 && wave < 1
            ? [1, 0.7].map((k) => (
                <div
                  key={k}
                  style={{
                    position: 'absolute',
                    left: 250,
                    top: 250,
                    width: 1500 * wave * k,
                    height: 1500 * wave * k,
                    borderRadius: '50%',
                    transform: 'translate(-50%,-50%)',
                    border: `${22 * (1 - wave)}px solid ${k === 1 ? W.magenta : W.cyan}`,
                    opacity: 1 - wave,
                  }}
                />
              ))
            : null}
          {/* Rastro: a mesma espiral, alguns quadros atrás */}
          {frame < LOCK
            ? [6, 4, 2].map((lag, i) => (
                <WebCodeSymbol key={lag} size={500} draw={0} nodes={nodesAt(frame - lag)} scatter={1} rotate={spin - lag * 5} style={{ position: 'absolute', opacity: 0.16 + i * 0.13 }} />
              ))
            : null}
          <WebCodeSymbol
            size={500}
            draw={interpolate(frame, [LOCK - 12, LOCK + 3], [0, 1], { ...clamp01, easing: ease.inOut })}
            nodes={nodesAt(frame)}
            scatter={1}
            rotate={spin}
            pulse={frame > LOCK + 12 ? ((frame - LOCK - 12) / 40) % 1 : undefined}
            glow={18 + Math.sin(frame / 12) * 8}
            style={{ position: 'absolute', transform: `scale(${frame < LOCK ? 0.94 : 0.94 + hit * 0.06})` }}
          />
        </div>
        <div style={{ position: 'relative', marginTop: 34, display: 'flex', alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 700, fontSize: F, lineHeight: 1.1, letterSpacing: '-0.035em', color: W.text, filter: full ? undefined : 'drop-shadow(0 8px 26px rgba(0,0,0,0.7))' }}>
          {word('Web', 0)}
          <span style={{ display: 'inline-block', margin: `0 ${F * 0.035}px 0 ${F * 0.05}px`, transform: `translateY(${F * 0.035}px)` }}>
            <NeonC height={F * 0.79} draw={interpolate(frame, [LOCK + 7, LOCK + 22], [0, 1], { ...clamp01, easing: ease.inOut })} />
          </span>
          {word('ode', 4)}
          {sweep > -20 && sweep < 120 ? (
            <div style={{ position: 'absolute', inset: '-10% 0', mixBlendMode: 'overlay', background: `linear-gradient(105deg, transparent ${sweep - 14}%, #fff ${sweep}%, transparent ${sweep + 14}%)` }} />
          ) : null}
        </div>
        {tagline ? (
          <div style={{ marginTop: 26, height: 60, fontFamily: TECH, fontWeight: 700, fontSize: fitText(tagline, width * 0.86, 46, 0.58), color: full ? '#C9C4EA' : '#fff', whiteSpace: 'pre', textShadow: '0 2px 18px rgba(0,0,0,0.8)' }}>
            {tagline.slice(0, typed)}
            <span style={{ opacity: typed > 0 && (typed < tagline.length || frame % 20 < 11) ? 1 : 0, color: W.magenta }}>▌</span>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- título */

export const webcodeTitleSchema = z.object({
  text: z.string().describe('Até 5 palavras. Marque o destaque com *asteriscos*; "|" quebra a linha'),
  label: z.string().default('').describe('Linha pequena em cima, como comentário de código; vazio = sem linha'),
  y: z.number().min(0).max(1).default(0.24).describe('Altura na tela (0 = topo, 1 = base)'),
});

const GLYPHS = '<>/{}[]=+*#$%01';

/** As letras se decifram a partir de símbolos de código, entre duas tags que se abrem. */
export const WebcodeTitle: React.FC<z.infer<typeof webcodeTitleSchema> & BaseMotionProps> = ({ text, label, y, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 7);
  const lines = parseRich(text).map(mergeEm);
  const full = Math.max(...lines.map((l) => Math.min(13, l.map((w) => w.text).join('').length)));
  const size = Math.min(150, (width * 0.8) / (Math.max(longestWord(lines), full) * 0.69));
  const open = enter(frame, fps, 0, 'snappy');
  let n = 0;
  const letters = (value: string) =>
    [...value].map((ch, i) => {
      const k = n++;
      const start = 3 + k * 0.9;
      const solved = ch === ' ' || frame >= start + 9;
      const seen = frame >= start;
      return (
        // A letra certa segura a largura; o símbolo passa por cima, então a linha não treme.
        <span key={i} style={{ position: 'relative', display: 'inline-block', whiteSpace: 'pre' }}>
          {/* visibility, e não opacity: o degradê recortado no texto ignora a opacidade da letra */}
          <span style={{ visibility: solved ? 'visible' : 'hidden' }}>{ch}</span>
          {seen && !solved ? (
            <span style={{ position: 'absolute', inset: 0, textAlign: 'center', fontFamily: TECH, color: k % 2 ? W.magenta : '#4FC3FF', WebkitTextFillColor: k % 2 ? W.magenta : '#4FC3FF' }}>
              {GLYPHS[Math.floor(random(`g-${k}-${Math.floor(frame / 2)}`) * GLYPHS.length)]}
            </span>
          ) : null}
        </span>
      );
    });
  const tag = (value: string, dir: number): React.ReactNode => (
    <span
      style={{
        position: 'absolute',
        top: '50%',
        [dir < 0 ? 'left' : 'right']: 0,
        fontFamily: TECH,
        fontWeight: 700,
        fontSize: 190,
        lineHeight: 1,
        backgroundImage: NEON,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        filter: `drop-shadow(0 0 22px ${W.violet})`,
        opacity: open * 0.95,
        transform: `translate(${-dir * (1 - open) * width * 0.4}px, -54%)`,
      }}
    >
      {value}
    </span>
  );
  const total = [...lines.flat().map((w) => w.text).join('')].length;
  const line = draw(frame, 6 + total * 0.9, 14);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 24, right: 24, top: height * y, transform: `translateY(-50%) scale(${1 - out * 0.06})` }}>
        {tag('<', -1)}
        {tag('>', 1)}
        <div style={{ textAlign: 'center', padding: '0 90px' }}>
          {label ? (
            <div style={{ fontFamily: TECH, fontWeight: 700, fontSize: 38, color: '#B9B2E6', marginBottom: 12, textShadow: '0 2px 14px #000', whiteSpace: 'pre' }}>{`// ${label}`.slice(0, Math.max(0, frame * 2))}</div>
          ) : null}
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.12, letterSpacing: '-0.04em', color: '#fff', filter: 'drop-shadow(0 6px 20px rgba(0,0,0,0.7))' }}>
            {lines.map((l, li) => (
              <div key={li}>
                {l.map((w, wi) =>
                  isSpace(w) ? (
                    <span key={wi}> </span>
                  ) : (
                    <span
                      key={wi}
                      style={{
                        display: 'inline-block',
                        whiteSpace: 'nowrap',
                        ...(w.em
                          ? {
                              padding: '0 0.05em',
                              backgroundImage: 'linear-gradient(100deg, #4CC4FF, #93A0FF 30%, #CF8BFF 60%, #FF7BFF)',
                              backgroundSize: '160% 100%',
                              backgroundPosition: `${50 + Math.sin(frame / 14) * 50}% 0`,
                              WebkitBackgroundClip: 'text',
                              backgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              filter: `drop-shadow(0 0 ${22 + Math.sin(frame / 8) * 8}px ${alpha(W.violet, 0.7)})`,
                            }
                          : null),
                      }}
                    >
                      {letters(w.text)}
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
          <div style={{ margin: '22px auto 0', width: `${line * 62}%`, height: 9, borderRadius: 9, background: NEON, boxShadow: `0 0 30px ${W.violet}` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------- janela/site */

export const webcodeWindowSchema = z.object({
  url: z.string().default('seunegocio.com.br').describe('Endereço digitado na barra'),
  title: z.string().default('Seu site no ar').describe('Título dentro do site, até 4 palavras'),
  button: z.string().default('Agendar agora').describe('Botão que recebe o clique'),
  status: z.string().default('Publicado').describe('Selo do fim, depois do clique'),
  phone: z.boolean().default(true).describe('Mostrar também a versão de celular'),
});

/** Caixa que nasce como rascunho tracejado e se preenche: é assim que o site "se constrói". */
const Piece: React.FC<{ x: number; y: number; w: number; h: number; r?: number; at: number; fill: string; children?: React.ReactNode; scale?: number }> = ({ x, y, w, h, r = 18, at, fill, children, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wire = draw(frame, at, 9);
  const solid = enter(frame, fps, at + 8, 'snappy');
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: `scale(${scale})` }}>
      <svg width={w} height={h} style={{ position: 'absolute', overflow: 'visible', opacity: 1 - Math.min(1, solid) }}>
        <rect width={w} height={h} rx={r} fill={alpha(W.blue, 0.12 * wire)} stroke="#6FA0FF" strokeWidth={3} pathLength={1} strokeDasharray={`${wire} 2`} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, borderRadius: r, background: fill, opacity: Math.min(1, solid), transform: `scale(${0.94 + solid * 0.06})`, overflow: 'hidden', display: 'grid', placeItems: 'center' }}>{children}</div>
    </div>
  );
};

export const WebcodeWindow: React.FC<z.infer<typeof webcodeWindowSchema> & BaseMotionProps> = ({ url, title, button, status, phone, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const typed = url.slice(0, Math.max(0, Math.floor((frame - 6) * 1.4)));
  // O clique acontece a 60% do tempo, mas nunca antes de o site terminar de montar.
  const CLICK = Math.max(44, Math.round(durationInFrames * 0.6));
  const move = interpolate(frame, [CLICK - 18, CLICK - 2], [0, 1], { ...clamp01, easing: ease.inOut });
  const press = interpolate(frame, [CLICK - 2, CLICK + 1, CLICK + 6], [0, 1, 0], clamp01);
  const ripple = interpolate(frame, [CLICK, CLICK + 16], [0, 1], { ...clamp01, easing: ease.out });
  const badge = enter(frame, fps, CLICK + 6, 'bouncy');
  const ph = enter(frame, fps, 24, 'bouncy');
  const WW = 920;
  const WH = 800;
  const tilt = Math.sin(frame / 30);
  return (
    <AbsoluteFill style={{ perspective: 1900, opacity: 1 - out, fontFamily: BODY }}>
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: height / 2 - WH / 2,
          width: WW,
          height: WH,
          transformStyle: 'preserve-3d',
          transform: `translateY(${(1 - p) * 500 - out * 50}px) rotateX(${(1 - p) * 50 + tilt * 2}deg) rotateY(${(1 - p) * 28 - 5 + tilt * 4}deg) scale(${0.8 + p * 0.2})`,
        }}
      >
        {/* Borda de luz girando em volta da janela */}
        <div style={{ position: 'absolute', inset: -5, borderRadius: 43, background: `conic-gradient(from ${frame * 5}deg, ${W.cyan}, ${W.blue}, ${alpha(W.violet, 0.25)}, ${W.magenta}, ${alpha(W.violet, 0.25)}, ${W.cyan})`, boxShadow: `0 50px 120px ${alpha(W.violet, 0.55)}` }} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 38, overflow: 'hidden', background: 'linear-gradient(160deg, #17132E, #0A0817)' }}>
          <div style={{ height: 88, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', background: 'rgba(255,255,255,0.05)', borderBottom: '2px solid rgba(255,255,255,0.08)' }}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
              <span key={c} style={{ width: 22, height: 22, borderRadius: 22, background: c }} />
            ))}
            <div style={{ flex: 1, height: 52, marginLeft: 16, borderRadius: 26, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', color: '#D9D5F5', fontWeight: 500, fontSize: 28, whiteSpace: 'nowrap' }}>
              <svg width={20} height={24} viewBox="0 0 20 24" fill="none" stroke="#6FE3A5" strokeWidth={3}>
                <rect x={2} y={10} width={16} height={12} rx={3} fill="#6FE3A5" />
                <path d="M5.500 10V7a4.500 4.500 0 0 1 9 0v3" />
              </svg>
              {typed}
              {typed.length < url.length ? <span style={{ color: W.magenta }}>|</span> : null}
            </div>
          </div>
          <Piece x={36} y={116} w={150} h={40} at={10} r={12} fill={NEON} />
          {[0, 1, 2].map((i) => (
            <Piece key={i} x={540 + i * 118} y={122} w={96} h={26} r={13} at={12 + i * 2} fill="rgba(255,255,255,0.22)" />
          ))}
          <Piece x={36} y={184} w={848} h={330} r={28} at={15} fill={`radial-gradient(circle at 88% 20%, ${alpha(W.magenta, 0.75)}, transparent 46%), linear-gradient(120deg, #1B3BE0, #5A24D6 60%, #8E1FD0)`} />
          <Piece x={72} y={222} w={530} h={82} r={14} at={20} fill="transparent">
            <div style={{ width: '100%', fontFamily: DISPLAY, fontWeight: 900, letterSpacing: '-0.03em', fontSize: fitText(title, 530, 64, 0.64), color: '#fff', whiteSpace: 'nowrap' }}>{title}</div>
          </Piece>
          {[430, 340].map((w, i) => (
            <Piece key={w} x={72} y={322 + i * 32} w={w} h={17} r={9} at={23 + i * 2} fill="rgba(255,255,255,0.5)" />
          ))}
          <Piece x={72} y={408} w={300} h={78} r={39} at={27} fill="#fff" scale={1 - press * 0.08}>
            <span style={{ fontWeight: 900, fontSize: fitText(button, 250, 32, 0.6), color: '#4A1FC4', whiteSpace: 'nowrap' }}>{button}</span>
          </Piece>
          {ripple > 0 && ripple < 1 ? (
            <span style={{ position: 'absolute', left: 222, top: 447, width: 420 * ripple, height: 420 * ripple, borderRadius: '50%', border: `${10 * (1 - ripple)}px solid #fff`, transform: 'translate(-50%,-50%)', opacity: 1 - ripple }} />
          ) : null}
          {[0, 1, 2].map((i) => (
            <Piece key={i} x={36 + i * 290} y={542} w={268} h={222} r={24} at={30 + i * 3} fill="rgba(255,255,255,0.08)">
              <div style={{ position: 'absolute', left: 26, right: 26, top: 24, bottom: 24 }}>
                {i === 1 ? (
                  // Gráfico que cresce
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: '100%' }}>
                    {[0.35, 0.55, 0.48, 0.75, 1].map((h, b) => (
                      <span key={b} style={{ flex: 1, height: `${h * 100 * draw(frame, 40 + b * 2, 14)}%`, borderRadius: 10, background: `linear-gradient(180deg, ${W.magenta}, ${W.blue})` }} />
                    ))}
                  </div>
                ) : (
                  <>
                    <div style={{ width: 66, height: 66, borderRadius: 20, background: i ? `linear-gradient(140deg, ${W.violet}, ${W.magenta})` : `linear-gradient(140deg, ${W.cyan}, ${W.blue})` }} />
                    {[1, 0.8, 0.55].map((w, k) => (
                      <div key={w} style={{ marginTop: k ? 13 : 26, width: `${w * 100}%`, height: k ? 13 : 19, borderRadius: 9, background: `rgba(255,255,255,${k ? 0.25 : 0.6})` }} />
                    ))}
                  </>
                )}
              </div>
            </Piece>
          ))}
        </div>

        {phone ? (
          <div
            style={{
              position: 'absolute',
              right: -34,
              bottom: -110,
              width: 282,
              height: 570,
              borderRadius: 52,
              padding: 11,
              boxSizing: 'border-box',
              background: 'linear-gradient(150deg, #5B5680, #17142B 40%, #3A3560)',
              boxShadow: '0 50px 90px rgba(0,0,0,0.7)',
              transform: `translateY(${(1 - ph) * 520}px) rotate(${5 - ph * 2 + tilt * 1.5}deg)`,
              opacity: Math.min(1, ph * 3),
            }}
          >
            <div style={{ position: 'relative', height: '100%', borderRadius: 42, overflow: 'hidden', background: '#0C0919' }}>
              <div style={{ height: 250, background: `radial-gradient(circle at 85% 15%, ${alpha(W.magenta, 0.8)}, transparent 55%), linear-gradient(130deg, #1B3BE0, #7A22D8)`, padding: '66px 22px 0', boxSizing: 'border-box' }}>
                <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 36, lineHeight: 1.05, color: '#fff', letterSpacing: '-0.03em' }}>{title}</div>
              </div>
              <div style={{ margin: '18px 18px 0', height: 56, borderRadius: 28, background: NEON, display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 700, fontSize: fitText(button, 180, 24, 0.6), whiteSpace: 'nowrap' }}>{button}</div>
              {[0, 1, 2].map((i) => {
                const r = enter(frame, fps, 34 + i * 4, 'snappy');
                return (
                  <div key={i} style={{ margin: '14px 18px 0', height: 50, borderRadius: 16, background: 'rgba(255,255,255,0.09)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px', opacity: Math.min(1, r), transform: `translateX(${(1 - r) * 60}px)` }}>
                    <span style={{ width: 28, height: 28, borderRadius: 9, background: [W.cyan, W.violet, W.magenta][i] }} />
                    <span style={{ width: 110 - i * 18, height: 11, borderRadius: 9, background: 'rgba(255,255,255,0.45)' }} />
                  </div>
                );
              })}
              <span style={{ position: 'absolute', top: 14, left: '50%', width: 84, height: 25, borderRadius: 20, background: '#000', transform: 'translateX(-50%)' }} />
            </div>
          </div>
        ) : null}

        {frame > CLICK - 20 ? (
          <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: 'absolute', left: 300 + (1 - move) * 420, top: 440 + (1 - move) * 320, opacity: Math.min(1, (frame - CLICK + 20) / 5), transform: `scale(${1 - press * 0.2})`, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.6))' }}>
            <path d="M4 2l16 9.500-7 1.700L9.500 20z" fill="#fff" stroke="#17142B" strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        ) : null}
        {status ? (
          <div style={{ position: 'absolute', left: -26, top: -54, display: 'flex', alignItems: 'center', gap: 16, padding: '20px 36px 20px 24px', borderRadius: 99, background: '#fff', color: '#17142B', fontWeight: 900, fontSize: 40, boxShadow: `0 24px 60px ${alpha(W.violet, 0.7)}`, transform: `scale(${badge}) rotate(${-4 + (1 - badge) * -16}deg)` }}>
            <span style={{ width: 50, height: 50, borderRadius: 50, background: NEON, display: 'grid', placeItems: 'center' }}>
              <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, CLICK + 10, 9)} />
              </svg>
            </span>
            {status}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- cenário */

export const sceneWebcodeSchema = z.object({
  ...sceneFields,
  symbol: z.boolean().default(true).describe('Símbolo da WebCode girando atrás de você'),
  speed: z.number().default(1).describe('Velocidade do movimento (1 = normal)'),
});
type SceneProps = z.infer<typeof sceneWebcodeSchema> & BaseMotionProps;

export const SceneWebcode: React.FC<SceneProps> = ({ symbol, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <NeonBackdrop speed={speed} />
      {symbol ? (
        <div style={{ position: 'absolute', left: width / 2, top: height * 0.34, transform: `translate(-50%,-50%) scale(${0.6 + p * 0.4})`, opacity: Math.min(1, p) }}>
          <WebCodeSymbol size={width * 1.3} draw={p} rotate={frame * 0.5 * speed - (1 - p) * 120} pulse={((frame * speed) / 60) % 1} glow={40} />
        </div>
      ) : null}
      <TopShade strength={0.5} />
    </AbsoluteFill>
  );
};

/** Nós de luz desfocados passando perto da câmera, só pelas laterais: o rosto fica livre. */
export const SceneWebcodeFront: React.FC<SceneProps> = ({ speed, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const out = exit(frame, durationInFrames, 8);
  const colors = [W.cyan, W.magenta, W.blue, W.violet];
  return (
    <AbsoluteFill style={{ overflow: 'hidden', opacity: 1 - out }}>
      {colors.map((c, i) => {
        const life = ((frame * speed) / (110 + i * 22) + i * 0.27) % 1;
        const size = 70 + (i % 3) * 46;
        return (
          <span
            key={c}
            style={{
              position: 'absolute',
              [i % 2 ? 'right' : 'left']: -size * 0.35,
              top: height * (1.05 - life * 1.2),
              width: size,
              height: size,
              borderRadius: '50%',
              background: `radial-gradient(circle at 65% 28%, #fff, ${c} 45%, ${alpha(c, 0.6)})`,
              filter: `blur(${4 + (i % 3) * 4}px)`,
              boxShadow: `0 0 60px ${c}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
