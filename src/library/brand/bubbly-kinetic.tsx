import React from 'react';
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import type { BaseMotionProps } from '../core/style-context';
import { MotionBlurDefs, motionBlur } from '../core/motion-blur';
import { fitText } from '../ad/base';
import { fontFamily } from '../type/fonts';
import { Bolha } from './Bolha';
import { BUBBLY as C } from './colors';

/**
 * Estilo "cinético" da Bubbly, tirado da referência do Instagram (Reel "Teia de aranha",
 * engenharia reversa em Projetos/bubbly/referencia-insta). Reel em pé, 1080x1920.
 * A cara do estilo: uma palavra gigante por tela, frase de apoio pequena em cima, fundo de cor
 * chapada que troca seco a cada frase, entrada sempre com desfoque de movimento, mini-mundos
 * ilustrados com contorno grosso e a Bolha abrindo e fechando.
 */
const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');
const INK = C.ink;
const W = 1080;
const H = 1920;

export const KIN_BACKGROUNDS = ['lavanda', 'roxo', 'rosa', 'amarelo', 'branco', 'preto', 'violeta'] as const;
type Bg = (typeof KIN_BACKGROUNDS)[number];
type Pal = { bg: string; ink: string; sub: string; tag: string; tagInk: string; echo: string; letters: string[] };
const LIGHT_LETTERS = ['#FFE58A', '#FFFFFF', '#FFC7D9', '#CFC2FF'];
const DARK_LETTERS = [INK, C.primary, C.rose, C.eye];
const PALETTE: Record<Bg, Pal> = {
  lavanda: { bg: '#CFC2FF', ink: INK, sub: C.eye, tag: INK, tagInk: '#FFFFFF', echo: '#BBA9FF', letters: DARK_LETTERS },
  roxo: { bg: '#2A1773', ink: '#FFFFFF', sub: '#CFC2FF', tag: '#FFE58A', tagInk: INK, echo: '#3D2896', letters: LIGHT_LETTERS },
  rosa: { bg: '#FFC7D9', ink: INK, sub: '#B8325C', tag: INK, tagInk: '#FFFFFF', echo: '#FFADC8', letters: DARK_LETTERS },
  amarelo: { bg: '#FFE58A', ink: INK, sub: '#7A5B00', tag: C.primary, tagInk: '#FFFFFF', echo: '#F7D35A', letters: DARK_LETTERS },
  branco: { bg: C.bg, ink: INK, sub: C.primary, tag: C.primary, tagInk: '#FFFFFF', echo: '#E6E2F3', letters: DARK_LETTERS },
  preto: { bg: INK, ink: '#FFFFFF', sub: C.lilac, tag: '#FFE58A', tagInk: INK, echo: '#2B2647', letters: LIGHT_LETTERS },
  violeta: { bg: C.primary, ink: '#FFFFFF', sub: C.soft, tag: '#FFE58A', tagInk: INK, echo: '#7F5FFF', letters: LIGHT_LETTERS },
};
const bg = (fallback: Bg) => z.enum(KIN_BACKGROUNDS).default(fallback).describe('Cor chapada do fundo; troque a cada frase, sem repetir a anterior');

/* ------------------------------------------------------------------ base */

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Progresso 0 a 1 a partir de `from` segundos, durante `length` segundos. */
const seg = (t: number, from: number, length: number) => clamp((t - from) / length);
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const backOut = Easing.out(Easing.back(1.7));
const inOut = Easing.inOut(Easing.cubic);
const hump = (p: number) => Math.sin(Math.PI * clamp(p));

const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** Fundo na tela toda e conteúdo numa prancheta 1080x1920 reduzida para caber (num vídeo deitado, fica no meio). */
const Board: React.FC<{ background: string; children?: React.ReactNode }> = ({ background, children }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(width / W, height / H);
  return (
    <AbsoluteFill style={{ background, overflow: 'hidden', fontFamily: BODY, color: INK }}>
      <MotionBlurDefs />
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, transform: `scale(${k})` }}>{children}</div>
    </AbsoluteFill>
  );
};

/** Frase de apoio: palavra a palavra, no tempo da fala (E5). */
const WordByWord: React.FC<{ text: string; t: number; color: string; size?: number; delay?: number }> = ({ text, t, color, size = 58, delay = 0 }) => (
  <div style={{ fontWeight: 700, fontSize: size, color, lineHeight: 1.18, textAlign: 'center', padding: '0 70px' }}>
    {text
      .split(' ')
      .filter(Boolean)
      .map((w, i) => {
        const p = outExpo(seg(t, delay + i * 0.07, 0.18));
        return (
          <span key={i} style={{ display: 'inline-block', margin: '0 .14em', opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
            {w}
          </span>
        );
      })}
  </div>
);

/** Palavra gigante: sobe com desfoque vertical (E2), opcionalmente em etiqueta (sticker) e com eco tom sobre tom (E3). */
const Giant: React.FC<{ text: string; t: number; pal: Pal; tag?: boolean; echo?: boolean; max?: number; delay?: number; color?: string }> = ({
  text,
  t,
  pal,
  tag = false,
  echo = false,
  max = 300,
  delay = 0,
  color,
}) => {
  const p = outExpo(seg(t, delay, 0.24));
  const pop = backOut(seg(t, delay + 0.02, 0.32));
  const size = fitText(text, tag ? 820 : 960, max, 0.68);
  const style: React.CSSProperties = { fontFamily: BRAND, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: '-.035em', textTransform: 'uppercase', whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', opacity: seg(t, delay, 0.04), transform: `translateY(${(1 - p) * 170}px)`, filter: motionBlur('y', 56 * (1 - p)) }}>
      {echo
        ? [3, 2, 1].map((j) => (
            <span key={j} aria-hidden style={{ ...style, position: 'absolute', left: 0, right: 0, textAlign: 'center', top: j * size * 0.86 * outExpo(seg(t, delay + 0.04 * j, 0.4)), color: pal.echo }}>
              {text}
            </span>
          ))
        : null}
      {tag ? (
        <span style={{ ...style, position: 'relative', color: pal.tagInk, background: pal.tag, padding: '.06em .26em .12em', borderRadius: size * 0.14, transform: `rotate(-3deg) scale(${pop})` }}>{text}</span>
      ) : (
        <span style={{ ...style, position: 'relative', color: color ?? pal.ink }}>{text}</span>
      )}
    </div>
  );
};

/** Bloco de texto do topo das cenas: frase pequena + palavra gigante. */
const Headline: React.FC<{ sub: string; word: string; t: number; pal: Pal; top?: number; tag?: boolean; max?: number; color?: string }> = ({ sub, word, t, pal, top = 170, tag, max = 230, color }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
    {sub ? <WordByWord text={sub} t={t} color={pal.sub} size={52} /> : null}
    {word ? <Giant text={word} t={t} pal={pal} tag={tag} max={max} delay={sub ? 0.1 : 0} color={color} /> : null}
  </div>
);

/** Celular desenhado (moldura escura e entalhe). */
const Phone: React.FC<{ w: number; style?: React.CSSProperties; screen?: string; children?: React.ReactNode }> = ({ w, style, screen = '#FFFFFF', children }) => (
  <div style={{ position: 'absolute', width: w, height: w * 2.05, borderRadius: w * 0.15, background: INK, padding: w * 0.03, boxSizing: 'border-box', boxShadow: '0 60px 110px rgba(23,20,43,.35)', ...style }}>
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: w * 0.12, overflow: 'hidden', background: screen }}>
      {children}
      <div style={{ position: 'absolute', top: w * 0.03, left: '50%', width: w * 0.28, height: w * 0.065, marginLeft: -w * 0.14, borderRadius: 99, background: INK }} />
    </div>
  </div>
);

/** Dedo que toca (E9): círculo branco que aperta e solta um anel. `taps` são os instantes dos toques. */
const Finger: React.FC<{ t: number; x: number; y: number; taps: number[]; visible: number }> = ({ t, x, y, taps, visible }) => {
  const press = Math.max(0, ...taps.map((s) => hump(seg(t, s, 0.2))));
  return (
    <>
      {taps.map((s) => {
        const r = seg(t, s + 0.05, 0.45);
        return r > 0 && r < 1 ? (
          <div key={s} style={{ position: 'absolute', left: x, top: y, width: 120, height: 120, margin: -60, borderRadius: '50%', border: `7px solid ${C.primary}`, boxSizing: 'border-box', opacity: 1 - r, transform: `scale(${lerp(0.5, 1.9, r)})` }} />
        ) : null;
      })}
      <div style={{ position: 'absolute', left: x, top: y, width: 78, height: 78, margin: -39, borderRadius: '50%', background: 'rgba(255,255,255,.92)', border: `4px solid ${INK}`, boxShadow: '0 10px 24px rgba(23,20,43,.3)', opacity: visible, transform: `scale(${1 - 0.2 * press})` }} />
    </>
  );
};

/** Caminho do dedo por quadros-chave [segundos, x, y]. */
const along = (t: number, keys: [number, number, number][]) => {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
  for (let i = 1; i < keys.length; i++) {
    const [t1, x1, y1] = keys[i];
    const [t0, x0, y0] = keys[i - 1];
    if (t <= t1) {
      const p = inOut((t - t0) / Math.max(0.001, t1 - t0));
      return { x: lerp(x0, x1, p), y: lerp(y0, y1, p) };
    }
  }
  const last = keys[keys.length - 1];
  return { x: last[1], y: last[2] };
};

const Heart: React.FC<{ x: number; y: number; s: number; color?: string; opacity?: number }> = ({ x, y, s, color = C.rose, opacity = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -6 C0 -18 -20 -22 -22 -6 C-23 6 -8 14 0 24 C8 14 23 6 22 -6 C20 -22 0 -18 0 -6Z"
    fill={color}
    stroke={INK}
    strokeWidth={4 / Math.max(0.2, s)}
    strokeLinejoin="round"
    opacity={opacity}
  />
);

/* ------------------------------------------------------- palavras gigantes */

const kinItemSchema = z.object({
  sub: z.string().default('').describe('Frase de apoio, pequena, em cima'),
  word: z.string().describe('A palavra-chave gigante, em caixa alta'),
  bg: bg('lavanda'),
  tag: z.boolean().default(false).describe('Palavra dentro de etiqueta inclinada, estilo adesivo'),
  echo: z.boolean().default(false).describe('Repete a palavra embaixo, tom sobre tom'),
});

export const bubblyKinWordsSchema = z.object({
  items: z
    .array(kinItemSchema)
    .min(1)
    .default([
      { sub: 'a vida de quem', word: 'ATENDE', bg: 'lavanda', tag: false, echo: false },
      { sub: 'é', word: 'CORRIDA', bg: 'roxo', tag: false, echo: true },
    ])
    .describe('Uma tela por item; o tempo do elemento é dividido igual entre eles'),
});

export const BubblyKinWords: React.FC<z.infer<typeof bubblyKinWordsSchema> & BaseMotionProps> = ({ items, durationInFrames }) => {
  const t = useTime();
  const { fps } = useVideoConfig();
  const each = durationInFrames / fps / items.length;
  const i = Math.min(items.length - 1, Math.floor(t / each));
  const item = items[i];
  const lt = t - i * each;
  const pal = PALETTE[item.bg];
  return (
    <Board background={pal.bg}>
      <div style={{ position: 'absolute', inset: 0, paddingBottom: item.echo ? 420 : 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
        {item.sub ? <WordByWord text={item.sub} t={lt} color={pal.sub} /> : null}
        <Giant text={item.word} t={lt} pal={pal} tag={item.tag} echo={item.echo} delay={item.sub ? 0.12 : 0} />
      </div>
    </Board>
  );
};

/* ------------------------------------------------- letras caindo + Bolha */

export const bubblyKinLettersSchema = z.object({
  word: z.string().default('CALMA!').describe('Palavra curta; cada letra cai de um jeito'),
  sub: z.string().default(''),
  bg: bg('violeta'),
  bolha: z.boolean().default(true).describe('A Bolha surge do redemoinho'),
  bubble: z.string().default('').describe('Fala da Bolha num balão; vazio = sem balão'),
});

export const BubblyKinLetters: React.FC<z.infer<typeof bubblyKinLettersSchema> & BaseMotionProps> = ({ word, sub, bg: background, bolha, bubble }) => {
  const t = useTime();
  const pal = PALETTE[background];
  const chars = Array.from(word);
  const size = fitText(word, 980, 340, 0.74);
  const swirl = seg(t, 0, 0.5);
  const bolhaIn = backOut(seg(t, 0.75, 0.45));
  return (
    <Board background={pal.bg}>
      {/* Redemoinho (E13): espiral girando que se fecha no centro e revela o fundo. */}
      {swirl < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: W / 2 - 1100,
            top: H / 2 - 1100,
            width: 2200,
            height: 2200,
            borderRadius: '50%',
            background: `repeating-conic-gradient(${pal.echo} 0 15deg, ${pal.bg} 15deg 30deg)`,
            transform: `rotate(${t * 1100}deg) scale(${1.2 * (1 - inOut(swirl))})`,
          }}
        />
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 470, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        {sub ? <WordByWord text={sub} t={t} color={pal.sub} delay={0.25} /> : null}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          {chars.map((ch, i) => {
            const p = backOut(seg(t, 0.3 + i * 0.06, 0.5));
            const side = i % 2 ? 1 : -1;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  fontFamily: BRAND,
                  fontWeight: 900,
                  fontSize: size,
                  lineHeight: 1,
                  whiteSpace: 'pre',
                  color: pal.letters[i % pal.letters.length],
                  opacity: seg(t, 0.3 + i * 0.06, 0.05),
                  transform: `translateY(${(1 - p) * -320}px) rotate(${(1 - p) * 28 * side}deg)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </div>
      {bolha ? (
        <div style={{ position: 'absolute', left: W / 2 - 190, top: 900, width: 380, transform: `translateY(${(1 - bolhaIn) * 260}px) scale(${bolhaIn})`, transformOrigin: '50% 100%' }}>
          <Bolha size={380} mood={t > 1.6 ? 'feliz' : 'piscadinha'} talking={!!bubble && t > 1.05} />
        </div>
      ) : null}
      {bolha && bubble ? (
        <div style={{ position: 'absolute', left: 610, top: 850, padding: '18px 34px', borderRadius: 40, background: '#FFFFFF', border: `5px solid ${INK}`, fontFamily: BRAND, fontWeight: 900, fontSize: 64, transform: `rotate(-6deg) scale(${backOut(seg(t, 1.05, 0.3))})`, transformOrigin: '0% 100%' }}>
          {bubble}
        </div>
      ) : null}
    </Board>
  );
};

/* --------------------------------------------- mensagens que não param */

export const bubblyKinChatSchema = z.object({
  sub: z.string().default('e o celular não para'),
  word: z.string().default('NO MEIO DO CORTE'),
  messages: z.array(z.string()).default(['tem horário amanhã?', 'oi?????', 'posso remarcar pra sexta?', 'quanto é a escova?', 'esqueci, desculpa 😅']).describe('Mensagens que pipocam, uma a uma'),
  bg: bg('roxo'),
});

export const BubblyKinChat: React.FC<z.infer<typeof bubblyKinChatSchema> & BaseMotionProps> = ({ sub, word, messages, bg: background }) => {
  const t = useTime();
  const pal = PALETTE[background];
  const last = 0.15 + messages.length * 0.28;
  const enter = outExpo(seg(t, 0, 0.3));
  const float = Math.sin(t * 3) * 10;
  return (
    <Board background={pal.bg}>
      {/* Mosaico de conversas inclinado (E11), rolando na diagonal: é o "caos". */}
      <div style={{ position: 'absolute', left: -500, top: -300, width: 2100, height: 2600, transform: `perspective(1600px) rotateX(24deg) rotateZ(-15deg) translateY(${(t * 160) % 230}px)`, opacity: 0.6 }}>
        {Array.from({ length: 6 * 11 }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: (i % 6) * 350, top: Math.floor(i / 6) * 230, width: 320, height: 200, borderRadius: 34, background: pal.echo, padding: 30, boxSizing: 'border-box' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: pal.sub, opacity: 0.45 }} />
            <div style={{ marginTop: 18, width: `${50 + ((i * 37) % 40)}%`, height: 20, borderRadius: 10, background: pal.sub, opacity: 0.35 }} />
            <div style={{ marginTop: 12, width: `${30 + ((i * 53) % 50)}%`, height: 20, borderRadius: 10, background: pal.sub, opacity: 0.25 }} />
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: W / 2 - 250, top: 260, perspective: 1600 }}>
        <Phone w={500} screen="#F4F1FF" style={{ transform: `translateY(${(1 - enter) * 900 + float}px) rotateY(-14deg) rotateZ(3deg)`, filter: motionBlur('y', 50 * (1 - enter)) }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 170, background: C.primary, display: 'flex', alignItems: 'flex-end', padding: '0 30px 26px', boxSizing: 'border-box', gap: 18 }}>
            <div style={{ width: 70, height: 70, borderRadius: '50%', background: C.soft }} />
            <div style={{ color: '#FFFFFF' }}>
              <div style={{ fontWeight: 700, fontSize: 32 }}>Clientes</div>
              <div style={{ fontSize: 24, opacity: 0.85 }}>{Math.round(lerp(3, 47, seg(t, 0.15, last)))} mensagens novas</div>
            </div>
          </div>
        </Phone>
      </div>
      {/* Balões que pipocam (E12), por cima do celular e passando das bordas. */}
      {messages.map((m, i) => {
        const p = backOut(seg(t, 0.15 + i * 0.28, 0.25));
        const left = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: 500 + i * 150,
              ...(left ? { left: 90 } : { right: 90 }),
              maxWidth: 760,
              padding: '24px 38px',
              borderRadius: 44,
              borderBottomLeftRadius: left ? 8 : 44,
              borderBottomRightRadius: left ? 44 : 8,
              background: '#FFFFFF',
              border: `5px solid ${INK}`,
              fontWeight: 700,
              fontSize: 48,
              color: INK,
              boxShadow: '0 16px 0 rgba(23,20,43,.25)',
              transform: `rotate(${(i % 3) - 1 === 0 ? 2 : ((i % 3) - 1) * 4}deg) scale(${p})`,
              transformOrigin: left ? '0% 100%' : '100% 100%',
            }}
          >
            {m}
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1330 }}>
        <Headline sub={sub} word={word} t={t - last} pal={pal} top={0} tag max={200} />
      </div>
    </Board>
  );
};

/* ------------------------------------------------ celular: agendar no toque */

export const bubblyKinPhoneSchema = z.object({
  sub: z.string().default('ela escolhe o serviço e o horário'),
  word: z.string().default('SOZINHA'),
  result: z.string().default('AGENDADO').describe('A palavra que aparece depois do último toque'),
  place: z.string().default('Studio Bia').describe('Nome do lugar, no topo da tela do celular'),
  service: z.string().default('Corte + escova'),
  time: z.string().default('10:00').describe('Horário tocado'),
  bg: bg('amarelo'),
});

const SERVICES = [
  ['Corte feminino', '1h · R$ 80'],
  ['', '1h30 · R$ 120'],
  ['Manicure', '40 min · R$ 45'],
];
const SLOTS = ['08:30', '09:00', '09:30', '09:45', '', '11:00', '14:00', '15:30', '16:00'];
const TAKEN = new Set([0, 3, 6]);

export const BubblyKinPhone: React.FC<z.infer<typeof bubblyKinPhoneSchema> & BaseMotionProps> = ({ sub, word, result, place, service, time, bg: background }) => {
  const t = useTime();
  const pal = PALETTE[background];
  const w = 560;
  const IW = w * 0.94;
  const IH = w * 2.05 - w * 0.06;
  const enter = outExpo(seg(t, 0, 0.35));
  const toTimes = outExpo(seg(t, 1.05, 0.3));
  const done = t >= 2.65;
  const chip = { x: 28 + 163 + 72, y: 260 + 120 + 45 };
  const zoom = inOut(seg(t, 1.15, 0.4)) - inOut(seg(t, 2.0, 0.35));
  const taps = [0.9, 1.7, 2.5];
  const finger = along(t, [
    [0.3, IW * 0.95, IH * 1.05],
    [0.85, IW * 0.5, 390],
    [1.1, IW * 0.5, 390],
    [1.65, chip.x, chip.y],
    [1.9, chip.x, chip.y],
    [2.45, IW * 0.5, IH - 115],
    [2.7, IW * 0.5, IH - 115],
    [3.1, IW * 1.1, IH * 1.1],
  ]);
  const okPop = backOut(seg(t, 2.65, 0.35));
  return (
    <Board background={pal.bg}>
      <Headline sub={done ? '' : sub} word={done ? result : word} t={done ? t - 2.65 : t} pal={pal} top={done ? 260 : 150} max={done ? 250 : 220} color={done ? C.ok : undefined} />
      <div style={{ position: 'absolute', left: W / 2 - w / 2, top: 640, perspective: 1800 }}>
        {/* Celular flutuando (E8). */}
        <Phone
          w={w}
          screen={C.bg}
          style={{
            transform: `translateY(${(1 - enter) * 1000 + Math.sin(t * 2.6) * 12}px) rotateY(${Math.sin(t * 1.6) * 7 - 8}deg) rotateZ(${Math.sin(t * 2) * 2}deg)`,
            filter: motionBlur('y', 56 * (1 - enter)),
          }}
        >
          {/* Zoom de câmera no alvo do toque (E10). */}
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.28 * zoom})`, transformOrigin: `${chip.x}px ${chip.y}px` }}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-toTimes * IW}px)` }}>
              <div style={{ position: 'absolute', left: 30, top: 70, fontFamily: BRAND, fontWeight: 900, fontSize: 34, color: C.primary, letterSpacing: '-.04em' }}>bubbly</div>
              <div style={{ position: 'absolute', left: 30, top: 115, fontWeight: 700, fontSize: 40 }}>{place}</div>
              <div style={{ position: 'absolute', left: 30, top: 172, fontSize: 28, color: C.muted }}>Escolha o serviço</div>
              {SERVICES.map(([name, info], i) => {
                const on = i === 1 && t >= 0.92;
                return (
                  <div key={i} style={{ position: 'absolute', left: 28, right: 28, top: 230 + i * 150, height: 128, borderRadius: 28, background: on ? C.soft : '#FFFFFF', border: `3px solid ${on ? C.primary : C.line}`, padding: '22px 26px', boxSizing: 'border-box' }}>
                    <div style={{ fontWeight: 700, fontSize: 32 }}>{name || service}</div>
                    <div style={{ fontSize: 24, color: C.muted, marginTop: 6 }}>{info}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - toTimes) * IW}px)` }}>
              <div style={{ position: 'absolute', left: 30, top: 115, fontWeight: 700, fontSize: 40 }}>Escolha o horário</div>
              <div style={{ position: 'absolute', left: 30, top: 172, fontSize: 28, color: C.muted }}>{service} · sábado</div>
              {SLOTS.map((slot, i) => {
                const on = i === 4 && t >= 1.72;
                const taken = TAKEN.has(i);
                return (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      left: 28 + (i % 3) * 163,
                      top: 260 + Math.floor(i / 3) * 120,
                      width: 145,
                      height: 90,
                      borderRadius: 24,
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                      fontSize: 32,
                      background: on ? C.primary : taken ? '#EFEDF6' : '#FFFFFF',
                      color: on ? '#FFFFFF' : taken ? '#B4B0C6' : INK,
                      border: `3px solid ${on ? C.primary : C.line}`,
                      textDecoration: taken ? 'line-through' : 'none',
                      transform: `scale(${on ? 1 + 0.12 * hump(seg(t, 1.72, 0.25)) : 1})`,
                    }}
                  >
                    {slot || time}
                  </div>
                );
              })}
              <div
                style={{
                  position: 'absolute',
                  left: 28,
                  right: 28,
                  top: IH - 170,
                  height: 110,
                  borderRadius: 99,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  fontWeight: 700,
                  fontSize: 36,
                  background: done ? '#22B573' : C.primary,
                  color: '#FFFFFF',
                  transform: `scale(${done ? lerp(0.9, 1, okPop) : 1})`,
                }}
              >
                {done ? `Agendado ✓` : `Confirmar ${time}`}
              </div>
            </div>
            <Finger t={t} x={finger.x} y={finger.y} taps={taps} visible={seg(t, 0.3, 0.15) * (1 - seg(t, 2.9, 0.2))} />
          </div>
        </Phone>
      </div>
      {done
        ? [0, 1, 2, 3, 4].map((i) => {
            const p = seg(t, 2.75 + i * 0.06, 0.8);
            return (
              <svg key={i} width={120} height={120} viewBox="-30 -30 60 60" style={{ position: 'absolute', left: W / 2 + (i % 2 ? 1 : -1) * (350 + ((i * 47) % 90)) - 60, top: 1250 - i * 70 - p * 420, opacity: 1 - p * p, transform: `scale(${backOut(seg(t, 2.75 + i * 0.06, 0.3))})` }}>
                <Heart x={0} y={0} s={1} color={i % 2 ? C.pink : C.primary} />
              </svg>
            );
          })
        : null}
    </Board>
  );
};

/* ----------------------------------------------------------- mini-mundos */

type PersonProps = {
  x: number;
  y: number;
  s?: number;
  skin?: string;
  hair?: string;
  hairStyle?: 'long' | 'bun' | 'short';
  shirt?: string;
  pants?: string;
  pose?: 'stand' | 'sit' | 'walk';
  phase?: number;
  phone?: boolean;
  glow?: boolean;
  wave?: number;
  flip?: boolean;
};

/** Personagem flat com contorno grosso. Origem nos pés; mede ~460 de altura em pé. */
const Person: React.FC<PersonProps> = ({ x, y, s = 1, skin = '#F2C4A0', hair = '#3A2418', hairStyle = 'long', shirt = C.primary, pants = C.night, pose = 'stand', phase = 0, phone = false, glow = false, wave = 0, flip = false }) => {
  const line = { stroke: INK, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  /** Membro com contorno: um traço escuro largo e um colorido mais fino por cima. */
  const limb = (d: string, color: string, width = 30) => (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 12} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
  const swing = pose === 'walk' ? Math.sin(phase) * 24 : 0;
  const bob = pose === 'walk' ? -Math.abs(Math.sin(phase)) * 8 : 0;
  const leg = (side: 1 | -1, rot: number) =>
    pose === 'sit' ? (
      <g key={side}>
        {limb(`M${side * 20} -190 L${side * 20 + 92} -186 L${side * 20 + 98} -22`, pants, 32)}
        <ellipse cx={side * 20 + 112} cy={-10} rx={30} ry={14} fill={INK} />
      </g>
    ) : (
      <g key={side} transform={`rotate(${rot} ${side * 20} -190)`}>
        {limb(`M${side * 20} -190 L${side * 22} -22`, pants, 32)}
        <ellipse cx={side * 22 + 10} cy={-10} rx={30} ry={14} fill={INK} />
      </g>
    );
  const waveRot = Math.sin(wave * 10) * 18;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s})`}>
      {hairStyle === 'long' ? <path d="M-60 -392 Q-66 -296 -40 -296 L40 -296 Q66 -296 60 -392 Z" fill={hair} {...line} /> : null}
      {leg(-1, swing)}
      {leg(1, -swing)}
      {limb(`M-54 -305 Q-${84 + swing / 2} -250 -${74 - swing} -196`, shirt, 28)}
      <circle cx={-(74 - swing)} cy={-190} r={17} fill={skin} {...line} />
      <rect x={-62} y={-338} width={124} height={176} rx={48} fill={shirt} {...line} />
      <rect x={-16} y={-356} width={32} height={26} fill={skin} />
      {wave > 0 ? (
        <g transform={`rotate(${waveRot} 54 -305)`}>
          {limb('M54 -305 Q100 -360 96 -420', shirt, 28)}
          <circle cx={96} cy={-430} r={19} fill={skin} {...line} />
        </g>
      ) : phone ? (
        <>
          {limb('M54 -305 Q86 -240 24 -262', shirt, 28)}
          <rect x={-4} y={-318} width={40} height={66} rx={8} fill={INK} transform="rotate(-12 16 -285)" />
          <rect x={2} y={-312} width={28} height={50} rx={5} fill={glow ? '#E9E2FF' : '#6D4AFF'} transform="rotate(-12 16 -285)" />
          <circle cx={20} cy={-262} r={17} fill={skin} {...line} />
        </>
      ) : (
        <>
          {limb(`M54 -305 Q${84 - swing / 2} -250 ${74 + swing} -196`, shirt, 28)}
          <circle cx={74 + swing} cy={-190} r={17} fill={skin} {...line} />
        </>
      )}
      <circle cx={0} cy={-394} r={56} fill={skin} {...line} />
      {hairStyle === 'short' ? (
        <path d="M-57 -392 Q-58 -458 0 -456 Q58 -458 57 -392 Q44 -420 10 -424 Q-30 -426 -57 -392 Z" fill={hair} {...line} />
      ) : (
        <path d="M-58 -398 Q-52 -460 0 -458 Q54 -460 58 -398 Q34 -424 0 -422 Q-32 -424 -58 -398 Z" fill={hair} {...line} />
      )}
      {hairStyle === 'bun' ? <circle cx={0} cy={-466} r={28} fill={hair} {...line} /> : null}
      <circle cx={-19} cy={-390} r={6} fill={INK} />
      <circle cx={19} cy={-390} r={6} fill={INK} />
      <circle cx={-34} cy={-372} r={10} fill={C.pink} opacity={0.6} />
      <circle cx={34} cy={-372} r={10} fill={C.pink} opacity={0.6} />
      <path d="M-16 -366 Q0 -350 16 -366" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

const line = { stroke: INK, strokeWidth: 6, strokeLinejoin: 'round' as const };
const WORLD_W = 1000;
const WORLD_H = 1140;

/** Card HTML por cima do mundo (notificação, balão de conversa). */
const Card: React.FC<{ left: number; top: number; width: number; p: number; origin?: string; background?: string; children: React.ReactNode; rotate?: number }> = ({ left, top, width, p, origin = '50% 0%', background = '#FFFFFF', children, rotate = 0 }) => (
  <div style={{ position: 'absolute', left, top, width, padding: '24px 30px', boxSizing: 'border-box', borderRadius: 38, background, border: `5px solid ${INK}`, boxShadow: '0 14px 0 rgba(23,20,43,.2)', transform: `rotate(${rotate}deg) scale(${p})`, transformOrigin: origin, opacity: p > 0 ? 1 : 0 }}>
    {children}
  </div>
);

const MiniBolha: React.FC<{ size?: number }> = ({ size = 70 }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: C.soft, display: 'grid', placeItems: 'center', flex: 'none', overflow: 'hidden' }}>
    <Bolha size={size * 0.8} mood="feliz" />
  </div>
);

type WorldProps = { t: number; name: string; service: string; when: string; clock: string; place: string; message: string; reply: string };

/** Noite em casa: a cliente marca pelo link, do sofá. Câmera abre do celular para a sala (E21). */
const SofaWorld: React.FC<WorldProps> = ({ t, clock }) => {
  const zoom = 1.6 - 0.6 * outExpo(seg(t, 0, 1));
  const twinkle = (i: number) => 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + i * 1.7));
  return (
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <radialGradient id="kin-lamp">
          <stop offset="0" stopColor="#FFE58A" stopOpacity={0.75} />
          <stop offset="1" stopColor="#FFE58A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="kin-screen">
          <stop offset="0" stopColor="#E9E2FF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#E9E2FF" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g transform={`translate(540 600) scale(${zoom}) translate(-540 -600)`}>
        <rect width={WORLD_W} height={WORLD_H} fill="#3B2A8C" />
        <rect y={930} width={WORLD_W} height={WORLD_H - 930} fill="#2A1773" />
        <rect x={80} y={130} width={300} height={360} rx={30} fill={C.night} {...line} />
        {[
          [140, 200],
          [210, 330],
          [320, 400],
          [150, 430],
          [260, 170],
        ].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r={7} fill="#FFFFFF" opacity={twinkle(i)} />
        ))}
        <circle cx={300} cy={230} r={48} fill="#FFE58A" />
        <circle cx={322} cy={214} r={42} fill={C.night} />
        <path d="M230 130 V490 M80 310 H380" stroke={INK} strokeWidth={6} />
        <g transform="translate(760 210)">
          <rect x={-120} y={-56} width={240} height={112} rx={30} fill={INK} {...line} />
          <text x={0} y={22} textAnchor="middle" fontFamily={BRAND} fontWeight={900} fontSize={62} fill="#FFE58A">
            {clock}
          </text>
        </g>
        <circle cx={880} cy={560} r={240} fill="url(#kin-lamp)" />
        <path d="M880 930 V600" stroke={INK} strokeWidth={10} />
        <path d="M820 600 L940 600 L910 500 L850 500 Z" fill="#FFE58A" {...line} />
        <rect x={170} y={600} width={680} height={230} rx={60} fill={C.pink} {...line} />
        <rect x={140} y={770} width={740} height={150} rx={50} fill="#FFB3CB" {...line} />
        <rect x={110} y={690} width={110} height={240} rx={50} fill={C.pink} {...line} />
        <rect x={800} y={690} width={110} height={240} rx={50} fill={C.pink} {...line} />
        <rect x={250} y={660} width={150} height={120} rx={40} fill="#FFE58A" {...line} transform="rotate(-8 325 720)" />
        <circle cx={520} cy={615} r={150} fill="url(#kin-screen)" opacity={0.6 + 0.3 * Math.sin(t * 5)} />
        <Person x={470} y={930} pose="sit" phone glow hair="#5B3A29" hairStyle="bun" shirt="#FFFFFF" pants={C.primary} />
      </g>
    </svg>
  );
};

/** Salão: você atendendo e o celular avisa o agendamento novo. */
const SalonWorld: React.FC<WorldProps> = ({ t }) => {
  const pan = -40 * seg(t, 0, 3);
  const buzz = t > 0.45 && t < 1.1 ? Math.sin(t * 90) * 6 : 0;
  const snip = Math.sin(t * 14) * 12;
  return (
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', inset: 0 }}>
      <rect width={WORLD_W} height={WORLD_H} fill={C.soft} />
      <g transform={`translate(${pan * 0.5} 0)`}>
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={i * 100 - 50} y={930} width={100} height={210} fill={i % 2 ? '#CFC2FF' : '#BBA9FF'} />
        ))}
        <rect x={290} y={250} width={420} height={500} rx={210} fill="#B9A6FF" {...line} />
        <rect x={320} y={280} width={360} height={440} rx={180} fill="#F8F7FC" {...line} />
        <path d="M400 360 L470 300 M420 420 L540 320" stroke="#E6E2F3" strokeWidth={18} strokeLinecap="round" />
        <rect x={760} y={360} width={220} height={18} fill={INK} />
        <rect x={780} y={290} width={44} height={70} rx={10} fill={C.pink} {...line} />
        <rect x={840} y={270} width={44} height={90} rx={10} fill="#FFE58A" {...line} />
        <rect x={900} y={300} width={44} height={60} rx={10} fill={C.primary} {...line} />
        <path d="M60 930 L80 800 L180 800 L200 930 Z" fill={C.rose} {...line} />
        <ellipse cx={100} cy={760} rx={36} ry={70} fill="#2FA36B" {...line} transform="rotate(-25 100 760)" />
        <ellipse cx={160} cy={750} rx={36} ry={74} fill="#2FA36B" {...line} transform="rotate(20 160 750)" />
      </g>
      <g transform={`translate(${pan} 0)`}>
        <rect x={392} y={560} width={196} height={220} rx={50} fill={INK} />
        <Person x={430} y={940} pose="sit" hair="#2B1B12" hairStyle="long" shirt="#B9A6FF" pants={C.night} skin="#C98E6B" />
        <path d="M352 800 L628 800" stroke={INK} strokeWidth={30} strokeLinecap="round" />
        <path d="M490 800 V930 M420 930 H560" stroke={INK} strokeWidth={14} strokeLinecap="round" />
        <Person x={700} y={950} hair="#1E1E1E" hairStyle="short" shirt={INK} pants="#5535E6" skin="#8D5A3B" />
        <g transform={`translate(612 520)`}>
          <g transform={`rotate(${-20 + snip})`}>
            <path d="M0 0 L-70 -14" stroke="#9AA0B4" strokeWidth={10} strokeLinecap="round" />
            <circle cx={22} cy={8} r={14} fill="none" stroke={C.rose} strokeWidth={8} />
          </g>
          <g transform={`rotate(${20 - snip})`}>
            <path d="M0 0 L-70 14" stroke="#9AA0B4" strokeWidth={10} strokeLinecap="round" />
            <circle cx={22} cy={-8} r={14} fill="none" stroke={C.rose} strokeWidth={8} />
          </g>
        </g>
        <rect x={780} y={800} width={260} height={140} fill="#FFC7D9" {...line} />
        <g transform={`translate(${880 + buzz} 776) rotate(-8)`}>
          <rect x={-55} y={-22} width={110} height={40} rx={10} fill={INK} />
          <rect x={-46} y={-16} width={92} height={28} rx={6} fill={t > 0.45 ? '#E9E2FF' : C.primary} />
        </g>
        {buzz !== 0 ? <path d="M820 730 Q810 750 820 770 M940 730 Q950 750 940 770" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" /> : null}
      </g>
    </svg>
  );
};

/** Rua: a cliente anda e o lembrete chega no WhatsApp. O cenário rola, ela fica (parallax, E21). */
const StreetWorld: React.FC<WorldProps> = ({ t }) => {
  const mod = (v: number, m: number) => ((v % m) + m) % m;
  return (
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', inset: 0 }}>
      <rect width={WORLD_W} height={WORLD_H} fill="#E9E2FF" />
      <circle cx={830} cy={170} r={72} fill="#FFE58A" {...line} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${mod(200 + i * 450 - t * 50, 1350) - 175} ${120 + i * 70})`}>
          <ellipse cx={0} cy={0} rx={90} ry={40} fill="#FFFFFF" />
          <ellipse cx={60} cy={-22} rx={60} ry={40} fill="#FFFFFF" />
        </g>
      ))}
      {Array.from({ length: 8 }, (_, i) => {
        const x = mod(i * 180 - t * 90, 1440) - 220;
        const h = 260 + ((i * 97) % 220);
        return (
          <g key={i}>
            <rect x={x} y={930 - h} width={160} height={h} fill={i % 2 ? '#CFC2FF' : '#B9A6FF'} {...line} />
            {Array.from({ length: Math.floor(h / 90) }, (_, j) => (
              <rect key={j} x={x + 34} y={930 - h + 30 + j * 90} width={36} height={46} rx={6} fill="#F8F7FC" />
            ))}
          </g>
        );
      })}
      {Array.from({ length: 4 }, (_, i) => {
        const x = mod(i * 340 - t * 260, 1360) - 180;
        return (
          <g key={i}>
            <path d={`M${x} 960 V840`} stroke={INK} strokeWidth={14} />
            <circle cx={x} cy={800} r={70} fill="#2FA36B" {...line} />
          </g>
        );
      })}
      <rect y={930} width={WORLD_W} height={WORLD_H - 930} fill="#9C87F2" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={mod(i * 170 - t * 420, 1360) - 180} y={1040} width={90} height={14} rx={7} fill="#F8F7FC" opacity={0.7} />
      ))}
      <Person x={230} y={1000} s={1.05} pose="walk" phase={t * 9} phone hair="#5B3A29" hairStyle="bun" shirt="#FFFFFF" pants={C.primary} />
    </svg>
  );
};

/** Porta do salão: a cliente chega no horário, a porta abre e saem corações. */
const DoorWorld: React.FC<WorldProps> = ({ t, place, clock }) => {
  const walk = inOut(seg(t, 0, 1.3));
  const walking = t < 1.3;
  const open = outExpo(seg(t, 1.25, 0.4));
  const push = 1 + 0.06 * seg(t, 0, 2.4);
  return (
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(560 700) scale(${push}) translate(-560 -700)`}>
        <rect width={WORLD_W} height={WORLD_H} fill="#FFE9F1" />
        <rect x={370} y={150} width={640} height={790} fill="#CFC2FF" {...line} />
        <rect x={470} y={200} width={420} height={116} rx={26} fill={INK} />
        <text x={680} y={278} textAnchor="middle" fontFamily={BRAND} fontWeight={900} fontSize={58} fill="#FFE58A">
          {place}
        </text>
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i}>
            <rect x={370 + i * 60} y={370} width={60} height={80} fill={i % 2 ? '#FFFFFF' : C.primary} stroke={INK} strokeWidth={4} />
            <path d={`M${370 + i * 60} 450 a30 30 0 0 0 60 0`} fill={i % 2 ? '#FFFFFF' : C.primary} stroke={INK} strokeWidth={4} />
          </g>
        ))}
        <g transform="translate(890 540)">
          <rect x={-80} y={-34} width={160} height={68} rx={34} fill="#FFFFFF" {...line} />
          <text x={0} y={16} textAnchor="middle" fontFamily={BRAND} fontWeight={900} fontSize={42} fill={INK}>
            {clock}
          </text>
        </g>
        <rect x={560} y={580} width={200} height={360} fill={C.night} {...line} />
        {open > 0.3 ? <Person x={660} y={940} s={0.92} hair="#1E1E1E" hairStyle="short" shirt={INK} pants="#5535E6" skin="#8D5A3B" wave={t} /> : null}
        <g transform={`translate(560 0) scale(${1 - 0.8 * open} 1) translate(-560 0)`}>
          <rect x={560} y={580} width={200} height={360} fill={C.eye} {...line} />
          <rect x={590} y={610} width={140} height={170} rx={14} fill="#E9E2FF" {...line} />
          <circle cx={735} cy={800} r={10} fill="#FFE58A" />
        </g>
        <rect x={810} y={600} width={160} height={200} fill="#E9E2FF" {...line} />
        <ellipse cx={890} cy={740} rx={30} ry={54} fill="#2FA36B" {...line} />
        <rect y={940} width={WORLD_W} height={WORLD_H - 940} fill="#B9A6FF" stroke={INK} strokeWidth={6} />
        <Person x={lerp(-140, 470, walk)} y={1010} s={1.02} pose={walking ? 'walk' : 'stand'} phase={t * 10} hair="#5B3A29" hairStyle="bun" shirt="#FFFFFF" pants={C.primary} />
        {Array.from({ length: 7 }, (_, i) => {
          const p = seg(t, 1.45 + i * 0.09, 1);
          return p > 0 ? <Heart key={i} x={660 + Math.sin(i * 2.4) * 200 * p} y={620 - 320 * p} s={1.8 * backOut(seg(t, 1.45 + i * 0.09, 0.3))} color={i % 2 ? C.pink : C.rose} opacity={1 - p * p} /> : null;
        })}
      </g>
    </svg>
  );
};

export const KIN_WORLDS = ['sofa', 'salao', 'lembrete', 'chegada'] as const;

export const bubblyKinWorldSchema = z.object({
  variant: z.enum(KIN_WORLDS).default('sofa').describe('sofa = cliente marca à noite; salao = aviso chega no meio do atendimento; lembrete = WhatsApp na rua; chegada = cliente chega no horário'),
  sub: z.string().default('23h, do sofá, ela'),
  word: z.string().default('MARCOU'),
  bg: bg('rosa'),
  name: z.string().default('Ana').describe('Nome da cliente'),
  service: z.string().default('Corte + escova'),
  when: z.string().default('sáb · 10h').describe('Dia e hora do agendamento'),
  clock: z.string().default('23:14').describe('Relógio desenhado na cena'),
  place: z.string().default('Studio Bia').describe('Nome do salão (placa da fachada)'),
  message: z.string().default('Oi, Ana! Amanhã às 10h tem Corte + escova com a gente ✂️ Confirma?').describe('Lembrete da cena "lembrete"'),
  reply: z.string().default('Confirmo! 💜').describe('Resposta da cliente na cena "lembrete"'),
});

export const BubblyKinWorld: React.FC<z.infer<typeof bubblyKinWorldSchema> & BaseMotionProps> = (props) => {
  const { variant, sub, word, bg: background, name, service, when, message, reply } = props;
  const t = useTime();
  const pal = PALETTE[background];
  const enter = outExpo(seg(t, 0, 0.3));
  const world = { ...props, t };
  return (
    <Board background={pal.bg}>
      <Headline sub={sub} word={word} t={t} pal={pal} top={150} />
      <div
        style={{
          position: 'absolute',
          left: 40,
          top: 700,
          width: WORLD_W,
          height: WORLD_H,
          borderRadius: 64,
          overflow: 'hidden',
          border: `7px solid ${INK}`,
          boxSizing: 'border-box',
          transform: `translateY(${(1 - enter) * 900}px)`,
          filter: motionBlur('y', 56 * (1 - enter)),
        }}
      >
        {variant === 'sofa' ? <SofaWorld {...world} /> : variant === 'salao' ? <SalonWorld {...world} /> : variant === 'lembrete' ? <StreetWorld {...world} /> : <DoorWorld {...world} />}
        {variant === 'sofa' ? (
          <Card left={430} top={250} width={420} p={backOut(seg(t, 1.05, 0.35))} origin="20% 100%" rotate={-3}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 54, height: 54, borderRadius: '50%', background: '#22B573', color: '#FFFFFF', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 34, flex: 'none' }}>✓</div>
              <div style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.15 }}>Horário marcado<div style={{ fontSize: 24, color: C.muted }}>{when}</div></div>
            </div>
          </Card>
        ) : null}
        {variant === 'salao' ? (
          <Card left={50} top={40} width={900} p={backOut(seg(t, 0.5, 0.35))} rotate={-1.5}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <MiniBolha size={86} />
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 26, color: C.primary, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>Novo agendamento</div>
                <div style={{ fontWeight: 700, fontSize: 38 }}>
                  {name} · {service}
                </div>
                <div style={{ fontSize: 30, color: C.muted }}>{when}</div>
              </div>
            </div>
          </Card>
        ) : null}
        {variant === 'lembrete' ? (
          <>
            <Card left={360} top={230} width={600} p={backOut(seg(t, 0.25, 0.35))} origin="0% 0%">
              <div style={{ display: 'flex', gap: 18 }}>
                <MiniBolha size={70} />
                <div style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.25 }}>{message}</div>
              </div>
            </Card>
            <Card left={520} top={560} width={430} p={backOut(seg(t, 1.0, 0.35))} origin="100% 0%" background={C.okBg}>
              <div style={{ fontWeight: 700, fontSize: 38 }}>{reply}</div>
              <div style={{ textAlign: 'right', fontWeight: 700, fontSize: 28, color: t > 1.45 ? C.primary : '#9A96AE' }}>✓✓</div>
            </Card>
          </>
        ) : null}
      </div>
    </Board>
  );
};

/* -------------------------------------------- fechamento: a Bolha desce */

export const bubblyKinEndSchema = z.object({
  question: z.string().default('E a sua agenda?'),
  cta: z.string().default('Testa grátis').describe('Texto do botão final'),
  handle: z.string().default('@bubbly.agent').describe('Perfil ou site embaixo do botão'),
  bubble: z.string().default('Psiu!').describe('Fala da Bolha'),
  bg: bg('lavanda'),
});

export const BubblyKinEnd: React.FC<z.infer<typeof bubblyKinEndSchema> & BaseMotionProps> = ({ question, cta, handle, bubble, bg: background }) => {
  const t = useTime();
  const pal = PALETTE[background];
  const size = 340;
  const length = lerp(-size - 40, 470, backOut(seg(t, 0, 0.75)));
  // Pêndulo amortecido (E25): balança no fio e assenta.
  const angle = 16 * Math.exp(-2.2 * t) * Math.cos(7 * t) * seg(t, 0.2, 0.3);
  const brand = backOut(seg(t, 1.3, 0.4));
  const underline = outExpo(seg(t, 1.9, 0.5));
  return (
    <Board background={pal.bg}>
      <div style={{ position: 'absolute', left: W / 2, top: 0, width: 0, height: 0, transform: `rotate(${angle}deg)`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', left: -3, top: 0, width: 6, height: Math.max(0, length + 20), background: INK }} />
        <div style={{ position: 'absolute', left: -size / 2, top: length }}>
          <Bolha size={size} mood={t > 2.2 ? 'piscadinha' : 'feliz'} talking={t > 0.9 && t < 2} look={[0.2, 0.1]} />
        </div>
      </div>
      {bubble ? (
        <div style={{ position: 'absolute', left: 700, top: 470, padding: '18px 34px', borderRadius: 40, background: '#FFFFFF', border: `5px solid ${INK}`, fontFamily: BRAND, fontWeight: 900, fontSize: 64, transform: `rotate(-6deg) scale(${backOut(seg(t, 0.85, 0.3))})`, transformOrigin: '0% 100%' }}>
          {bubble}
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <WordByWord text={question} t={t} color={pal.sub} size={66} delay={0.9} />
        <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 230, lineHeight: 1, letterSpacing: '-.045em', color: C.primary, transform: `scale(${brand})`, opacity: brand > 0 ? 1 : 0 }}>bubbly</div>
        <div style={{ position: 'relative', marginTop: 30, padding: '30px 70px', borderRadius: 99, background: INK, color: '#FFFFFF', fontWeight: 700, fontSize: 60, transform: `scale(${backOut(seg(t, 1.6, 0.35))})` }}>
          {cta}
          {/* Traço desenhado (E16) embaixo do botão. */}
          <svg width={460} height={60} viewBox="0 0 460 60" style={{ position: 'absolute', left: '50%', bottom: -70, marginLeft: -230, overflow: 'visible' }}>
            <path d="M10 30 Q120 5 230 30 T450 26" fill="none" stroke="#FFE58A" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - underline} />
          </svg>
        </div>
        <div style={{ marginTop: 70, fontWeight: 700, fontSize: 42, color: pal.sub, opacity: seg(t, 2.1, 0.3) }}>{handle}</div>
      </div>
    </Board>
  );
};
