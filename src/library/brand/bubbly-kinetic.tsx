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
// Skill bubbly-reels: Quicksand em todo texto; Nunito 900 só no wordmark "bubbly".
const TITLE = BODY;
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
const pace = z.number().min(0.4).max(1.6).default(1).describe('Ritmo da cena: 1 = normal; menor = mais devagar, para música lenta e pesada');
const bg = (fallback: Bg) => z.enum(KIN_BACKGROUNDS).default(fallback).describe('Cor chapada do fundo; troque a cada frase, sem repetir a anterior');

/* ------------------------------------------------------------------ base */

const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Progresso 0 a 1 a partir de `from` segundos, durante `length` segundos. */
export const seg = (t: number, from: number, length: number) => clamp((t - from) / length);
export const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
export const backOut = Easing.out(Easing.back(1.7));
export const inOut = Easing.inOut(Easing.cubic);
export const hump = (p: number) => Math.sin(Math.PI * clamp(p));

export const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** Fundo na tela toda e conteúdo numa prancheta 1080x1920 reduzida para caber (num vídeo deitado, fica no meio). */
export const Board: React.FC<{ background: string; children?: React.ReactNode }> = ({ background, children }) => {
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
  const style: React.CSSProperties = { fontFamily: TITLE, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '-.02em', textTransform: 'uppercase', whiteSpace: 'nowrap' };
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

/** Sombras macias, iguais às do sistema: nada de contorno grosso, o objeto flutua. */
const SHADOW = '0 70px 110px -34px rgba(27,17,64,.5), 0 26px 50px -20px rgba(27,17,64,.3)';
const SHADOW_SM = '0 28px 54px -18px rgba(27,17,64,.38), 0 10px 22px -10px rgba(27,17,64,.2)';
/** Borda fina do celular flutuante (fração da largura). A tela útil é `w * PHONE_IN` por `w * 2.05 - w * (1 - PHONE_IN)`. */
const PHONE_BEZEL = 0.014;
const PHONE_IN = 1 - PHONE_BEZEL * 2;

/** Celular flutuante: borda clara e fina, cantos bem redondos e sombra macia (como as telas do sistema). */
const Phone: React.FC<{ w: number; style?: React.CSSProperties; screen?: string; children?: React.ReactNode }> = ({ w, style, screen = '#FFFFFF', children }) => (
  <div style={{ position: 'absolute', width: w, height: w * 2.05, borderRadius: w * 0.14, background: 'linear-gradient(160deg, #FFFFFF, #E4DEF8)', padding: w * PHONE_BEZEL, boxSizing: 'border-box', boxShadow: SHADOW, ...style }}>
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: w * 0.126, overflow: 'hidden', background: screen }}>
      {children}
      <div style={{ position: 'absolute', top: w * 0.028, left: '50%', width: w * 0.24, height: w * 0.058, marginLeft: -w * 0.12, borderRadius: 99, background: INK }} />
    </div>
  </div>
);

/** Card branco flutuante (notificação, aviso), sem contorno. */
const Glass: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: 'absolute', background: 'rgba(255,255,255,.97)', borderRadius: 34, boxShadow: SHADOW_SM, padding: '22px 28px', boxSizing: 'border-box', ...style }}>{children}</div>
);

const AV_COLORS = [C.primary, C.pink, '#F2A93B', C.violet, '#2FA36B'];
const Avatar: React.FC<{ name: string; size?: number; color?: string }> = ({ name, size = 64, color = C.primary }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: color, color: '#FFFFFF', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size * 0.42, flex: 'none' }}>{name.slice(0, 1)}</div>
);

/** Topo das telas do app: logo pequeno + título. */
const AppTop: React.FC<{ title: string; sub?: string; right?: React.ReactNode }> = ({ title, sub, right }) => (
  <>
    <div style={{ position: 'absolute', left: 28, top: 66, fontFamily: BRAND, fontWeight: 900, fontSize: 28, color: C.primary, letterSpacing: '-.04em' }}>bubbly</div>
    <div style={{ position: 'absolute', left: 28, top: 102, fontWeight: 700, fontSize: 38, color: INK }}>{title}</div>
    {sub ? <div style={{ position: 'absolute', left: 28, top: 152, fontSize: 23, color: C.muted }}>{sub}</div> : null}
    {right ? <div style={{ position: 'absolute', right: 26, top: 110 }}>{right}</div> : null}
  </>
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
      <div style={{ position: 'absolute', left: x, top: y, width: 78, height: 78, margin: -39, borderRadius: '50%', background: 'rgba(255,255,255,.85)', boxShadow: `0 0 0 3px rgba(109,74,255,.35), 0 12px 26px rgba(27,17,64,.3)`, opacity: visible, transform: `scale(${1 - 0.2 * press})` }} />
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
  pulseEvery: z.number().min(0).max(4).default(0).describe('Segundos entre batidas da música: a palavra dá um pulso em cada uma, contando da entrada (0 = parada)'),
});

export const BubblyKinWords: React.FC<z.infer<typeof bubblyKinWordsSchema> & BaseMotionProps> = ({ items, pulseEvery, durationInFrames }) => {
  const t = useTime();
  const { fps } = useVideoConfig();
  const each = durationInFrames / fps / items.length;
  const i = Math.min(items.length - 1, Math.floor(t / each));
  const item = items[i];
  const lt = t - i * each;
  const pal = PALETTE[item.bg];
  // A primeira batida é a própria entrada da palavra; o pulso só vale da segunda em diante.
  const pulse = pulseEvery && lt >= pulseEvery ? Math.exp(-7 * (lt % pulseEvery)) : 0;
  return (
    <Board background={pal.bg}>
      <div style={{ position: 'absolute', inset: 0, paddingBottom: item.echo ? 420 : 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30, transform: `scale(${1 + 0.07 * pulse})` }}>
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
                  fontFamily: TITLE,
                  fontWeight: 700,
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
        // Balão flutuante como as mensagens do app: branco, sem contorno, sombra macia; primeiro "digitando", depois a fala.
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: 800 + Math.sin(t * 2.4) * 12,
            padding: '20px 36px 24px',
            borderRadius: 46,
            borderBottomLeftRadius: 12,
            background: '#FFFFFF',
            boxShadow: SHADOW_SM,
            transform: `rotate(${-3 + Math.sin(t * 1.7) * 1.2}deg) scale(${backOut(seg(t, 1.05, 0.35))})`,
            transformOrigin: '0% 100%',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700, color: C.primary, marginBottom: 4 }}>Bolha · agora</div>
          {t < 1.4 ? (
            <div style={{ display: 'flex', gap: 12, height: 76, alignItems: 'center' }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 18, height: 18, borderRadius: '50%', background: C.lilac, transform: `translateY(${-8 * hump(((t * 2.6 + i * 0.22) % 1) * 1.4)}px)` }} />
              ))}
            </div>
          ) : (
            <div style={{ fontFamily: TITLE, fontWeight: 700, fontSize: 64, lineHeight: 1.15, color: INK, opacity: outExpo(seg(t, 1.4, 0.2)) }}>{bubble}</div>
          )}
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
  pace,
  bg: bg('roxo'),
});

const CHAT_NAMES = ['Ana', 'Carla', 'Júlia', 'Bea', 'Lu'];

export const BubblyKinChat: React.FC<z.infer<typeof bubblyKinChatSchema> & BaseMotionProps> = ({ sub, word, messages, pace: speed, bg: background }) => {
  const t = useTime() * speed;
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
        <Phone w={500} screen="#FFFFFF" style={{ transform: `translateY(${(1 - enter) * 900 + float}px) rotateY(-10deg) rotateZ(2deg)`, filter: motionBlur('y', 50 * (1 - enter)) }}>
          {/* Tela de conversas do app: cada mensagem nova entra no topo da lista com o contador subindo. */}
          <AppTop
            title="Conversas"
            right={<div style={{ padding: '6px 16px', borderRadius: 99, background: C.soft, color: C.primary, fontWeight: 700, fontSize: 22 }}>{Math.round(lerp(3, 47, seg(t, 0.15, last)))} novas</div>}
          />
          {messages.map((m, i) => {
            const p = outExpo(seg(t, 0.15 + i * 0.28, 0.25));
            const fresh = t >= 0.15 + i * 0.28 && t < 0.15 + (i + 1) * 0.28;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  top: 200 + i * 124,
                  height: 112,
                  borderRadius: 26,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '0 14px',
                  boxSizing: 'border-box',
                  background: fresh ? C.soft : '#FFFFFF',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 60}px)`,
                }}
              >
                <Avatar name={CHAT_NAMES[i % CHAT_NAMES.length]} size={64} color={AV_COLORS[i % AV_COLORS.length]} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 27 }}>
                    {CHAT_NAMES[i % CHAT_NAMES.length]}
                    <span style={{ fontSize: 19, fontWeight: 600, color: C.primary }}>agora</span>
                  </div>
                  <div style={{ fontSize: 22, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m}</div>
                </div>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: C.primary, color: '#FFFFFF', display: 'grid', placeItems: 'center', fontSize: 19, fontWeight: 700, flex: 'none' }}>{1 + ((i * 3) % 4)}</div>
              </div>
            );
          })}
        </Phone>
      </div>
      {/* Balões que pipocam (E12), flutuando por cima do celular: brancos, sem contorno, sombra macia. */}
      {messages.map((m, i) => {
        const p = backOut(seg(t, 0.15 + i * 0.28, 0.3));
        const left = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: 470 + i * 150 + Math.sin(t * 2.2 + i) * 8,
              ...(left ? { left: 70 } : { right: 70 }),
              maxWidth: 700,
              padding: '18px 34px 22px',
              borderRadius: 40,
              borderBottomLeftRadius: left ? 10 : 40,
              borderBottomRightRadius: left ? 40 : 10,
              background: '#FFFFFF',
              boxShadow: SHADOW_SM,
              color: INK,
              opacity: p > 0 ? 1 : 0,
              transform: `rotate(${left ? -2 : 2}deg) scale(${p})`,
              transformOrigin: left ? '0% 100%' : '100% 100%',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 700, color: AV_COLORS[i % AV_COLORS.length] }}>{CHAT_NAMES[i % CHAT_NAMES.length]}</div>
            <div style={{ fontWeight: 700, fontSize: 44, lineHeight: 1.2 }}>{m}</div>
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
  const IW = w * PHONE_IN;
  const IH = w * 2.05 - w * PHONE_BEZEL * 2;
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
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      left: 24,
                      right: 24,
                      top: 230 + i * 150,
                      height: 128,
                      borderRadius: 28,
                      background: on ? C.soft : '#FFFFFF',
                      boxShadow: on ? `inset 0 0 0 3px ${C.primary}` : '0 10px 26px -12px rgba(27,17,64,.28)',
                      padding: '22px 26px',
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                    }}
                  >
                    <div style={{ width: 64, height: 64, borderRadius: 20, background: on ? C.primary : C.soft, color: on ? '#FFFFFF' : C.primary, display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 700, flex: 'none' }}>{on ? '✓' : '✂'}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 31 }}>{name || service}</div>
                      <div style={{ fontSize: 23, color: C.muted, marginTop: 4 }}>{info}</div>
                    </div>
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
                      background: on ? C.primary : taken ? '#F1EFF7' : '#FFFFFF',
                      color: on ? '#FFFFFF' : taken ? '#B4B0C6' : INK,
                      boxShadow: on ? '0 16px 30px -12px rgba(109,74,255,.7)' : taken ? 'none' : '0 8px 20px -10px rgba(27,17,64,.28)',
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

const MiniBolha: React.FC<{ size?: number }> = ({ size = 70 }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: C.soft, display: 'grid', placeItems: 'center', flex: 'none', overflow: 'hidden' }}>
    <Bolha size={size * 0.8} mood="feliz" />
  </div>
);

type WorldProps = { t: number; name: string; service: string; when: string; clock: string; place: string; message: string; reply: string; deposit: string };

/** Tela de fundo das cenas novas: degradê, brilhos desfocados e conteúdo em HTML (nada de contorno grosso). */
const Scene: React.FC<{ background: string; children: React.ReactNode }> = ({ background, children }) => (
  <div style={{ position: 'absolute', inset: 0, background, overflow: 'hidden' }}>{children}</div>
);
const Glow: React.FC<{ x: number; y: number; r: number; color: string; opacity?: number }> = ({ x, y, r, color, opacity = 1 }) => (
  <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, opacity }} />
);
const Check: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: '#22B573', color: '#FFFFFF', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size * 0.55, flex: 'none' }}>✓</div>
);

/** Noite em casa: o celular da cliente com o link de agendamento da Bubbly, a sala escura e elegante atrás. */
const SofaScene: React.FC<WorldProps> = ({ t, clock, when, service, place }) => {
  const zoom = 1.3 - 0.3 * outExpo(seg(t, 0, 1.1));
  const twinkle = (i: number) => 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i * 1.9));
  const w = 420;
  const IW = w * PHONE_IN;
  const doneIn = seg(t, 1.0, 0.18);
  const ok = backOut(seg(t, 1.0, 0.45));
  const press = hump(seg(t, 0.78, 0.22));
  const toast = backOut(seg(t, 1.2, 0.4));
  return (
    <Scene background="linear-gradient(180deg, #33208F 0%, #1B1140 100%)">
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '500px 640px' }}>
        {/* Janela em arco com lua e estrelas. */}
        <div style={{ position: 'absolute', left: 70, top: 90, width: 270, height: 380, borderRadius: '135px 135px 28px 28px', background: 'linear-gradient(180deg, #4A35B8, #2A1773)', boxShadow: 'inset 0 0 0 10px rgba(255,255,255,.06)', overflow: 'hidden' }}>
          <Glow x={185} y={110} r={120} color="rgba(255,229,138,.45)" />
          <div style={{ position: 'absolute', left: 150, top: 76, width: 70, height: 70, borderRadius: '50%', background: '#FFE58A', boxShadow: 'inset -18px -6px 0 0 #F2CF5B' }} />
          {[
            [50, 120],
            [90, 230],
            [200, 260],
            [60, 320],
            [120, 70],
            [230, 190],
          ].map(([sx, sy], i) => (
            <div key={i} style={{ position: 'absolute', left: sx, top: sy, width: 7, height: 7, borderRadius: '50%', background: '#FFFFFF', opacity: twinkle(i) }} />
          ))}
        </div>
        {/* Luz quente do abajur. */}
        <Glow x={900} y={560} r={330} color="rgba(255,214,150,.38)" />
        <div style={{ position: 'absolute', left: 860, top: 470, width: 90, height: 70, borderRadius: '20px 20px 8px 8px', background: 'linear-gradient(180deg, #FFE9B0, #F5C76A)' }} />
        <div style={{ position: 'absolute', left: 902, top: 540, width: 6, height: 420, background: 'rgba(255,255,255,.18)' }} />
        {/* Sofá em silhueta, sem contorno. */}
        <div style={{ position: 'absolute', left: 30, top: 760, width: 940, height: 260, borderRadius: 90, background: 'linear-gradient(180deg, #4A2FA8, #34208A)' }} />
        <div style={{ position: 'absolute', left: -10, top: 860, width: 1020, height: 300, borderRadius: '80px 80px 0 0', background: 'linear-gradient(180deg, #3D2896, #24145E)' }} />
        <div style={{ position: 'absolute', left: 90, top: 800, width: 170, height: 120, borderRadius: 40, background: '#FF8FB1', opacity: 0.85, transform: 'rotate(-8deg)' }} />
        {/* Brilho da tela no rosto da sala. */}
        <Glow x={500} y={640} r={360} color="rgba(207,194,255,.55)" opacity={0.75 + 0.15 * Math.sin(t * 4)} />
        {/* Celular da cliente: link de agendamento e confirmação. */}
        <Phone w={w} screen="#FFFFFF" style={{ left: 290, top: 250 + Math.sin(t * 2.2) * 8, transform: `rotate(${-3 + Math.sin(t * 1.4) * 1}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - doneIn }}>
            <AppTop title={place} sub="Agende seu horário" />
            <div style={{ position: 'absolute', left: 22, right: 22, top: 210, height: 116, borderRadius: 26, background: C.soft, boxShadow: `inset 0 0 0 3px ${C.primary}`, display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px', boxSizing: 'border-box' }}>
              <div style={{ width: 58, height: 58, borderRadius: 18, background: C.primary, color: '#FFFFFF', display: 'grid', placeItems: 'center', fontSize: 28, fontWeight: 700 }}>✓</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 28 }}>{service}</div>
                <div style={{ fontSize: 21, color: C.muted }}>1h30 · R$ 120</div>
              </div>
            </div>
            <div style={{ position: 'absolute', left: 26, top: 360, fontSize: 22, fontWeight: 700, color: C.muted }}>Sábado</div>
            {['09:00', '10:00', '11:00', '14:00', '15:30', '16:00'].map((s, i) => {
              const on = i === 1;
              return (
                <div
                  key={s}
                  style={{
                    position: 'absolute',
                    left: 22 + (i % 3) * ((IW - 44 + 14) / 3),
                    top: 400 + Math.floor(i / 3) * 92,
                    width: (IW - 44 - 28) / 3,
                    height: 76,
                    borderRadius: 22,
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: 27,
                    background: on ? C.primary : '#FFFFFF',
                    color: on ? '#FFFFFF' : INK,
                    boxShadow: on ? '0 14px 26px -10px rgba(109,74,255,.7)' : '0 8px 18px -10px rgba(27,17,64,.3)',
                  }}
                >
                  {s}
                </div>
              );
            })}
            <div style={{ position: 'absolute', left: 22, right: 22, bottom: 60, height: 84, borderRadius: 99, background: C.primary, color: '#FFFFFF', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 30, transform: `scale(${1 - 0.06 * press})`, boxShadow: '0 18px 34px -14px rgba(109,74,255,.8)' }}>
              Confirmar 10:00
            </div>
          </div>
          <div style={{ position: 'absolute', inset: 0, opacity: doneIn, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 230, boxSizing: 'border-box', background: 'linear-gradient(180deg, #F3EFFF, #FFFFFF 60%)' }}>
            <div style={{ transform: `scale(${ok})` }}>
              <Check size={150} />
            </div>
            <div style={{ marginTop: 40, fontWeight: 700, fontSize: 38 }}>Horário marcado!</div>
            <div style={{ marginTop: 10, fontSize: 25, color: C.muted }}>{service}</div>
            <div style={{ marginTop: 18, padding: '12px 28px', borderRadius: 99, background: C.soft, color: C.primary, fontWeight: 700, fontSize: 30 }}>{when}</div>
          </div>
        </Phone>
        {/* Relógio flutuante de vidro. */}
        <div style={{ position: 'absolute', left: 650, top: 120 + Math.sin(t * 1.8) * 10, padding: '18px 34px 22px', borderRadius: 34, background: 'rgba(255,255,255,.12)', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.22), 0 30px 60px -20px rgba(0,0,0,.5)', backdropFilter: 'blur(10px)' }}>
          <div style={{ fontFamily: TITLE, fontWeight: 700, fontSize: 70, color: '#FFE58A', lineHeight: 1 }}>{clock}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#CFC2FF', marginTop: 6 }}>sexta · noite</div>
        </div>
      </div>
      <Glass style={{ left: 30, top: 940 + Math.sin(t * 2) * 6, width: 400, display: 'flex', alignItems: 'center', gap: 18, transform: `scale(${toast})`, transformOrigin: '100% 50%', opacity: toast > 0 ? 1 : 0 }}>
        <Check size={56} />
        <div style={{ fontWeight: 700, fontSize: 29, lineHeight: 1.15 }}>
          Horário marcado
          <div style={{ fontSize: 23, fontWeight: 600, color: C.muted }}>{when}</div>
        </div>
      </Glass>
    </Scene>
  );
};

const AGENDA_TOP = 210;
const HOUR = 104;
/** Bloco da agenda do app, posicionado pela hora (8h = topo da grade). */
const AgendaBlock: React.FC<{ from: number; to: number; who: string; what: string; tint: string; bar: string; style?: React.CSSProperties }> = ({ from, to, who, what, tint, bar, style }) => (
  <div
    style={{
      position: 'absolute',
      left: 96,
      right: 18,
      top: AGENDA_TOP + (from - 8) * HOUR + 3,
      height: (to - from) * HOUR - 6,
      borderRadius: 18,
      background: tint,
      boxShadow: `inset 6px 0 0 ${bar}`,
      padding: '12px 18px 0 24px',
      boxSizing: 'border-box',
      overflow: 'hidden',
      ...style,
    }}
  >
    <div style={{ fontWeight: 700, fontSize: 25, color: INK }}>{who}</div>
    <div style={{ fontSize: 20, color: C.muted }}>{what}</div>
  </div>
);

/** Salão: a agenda do app no celular da profissional; chega o aviso e o horário da Ana aparece sozinho. */
const SalonScene: React.FC<WorldProps> = ({ t, name, service, when }) => {
  const banner = outExpo(seg(t, 0.4, 0.4));
  const buzz = t > 0.45 && t < 0.95 ? Math.sin(t * 80) * 4 : 0;
  const slot = backOut(seg(t, 0.7, 0.45));
  const ring = seg(t, 0.85, 0.8);
  return (
    <Scene background="linear-gradient(170deg, #F6F2FF 0%, #DCD1FF 100%)">
      {/* Espelho em arco e prateleira, só em silhueta clara: lembra o salão sem desenhar gente. */}
      <div style={{ position: 'absolute', left: 50, top: 170, width: 300, height: 560, borderRadius: '150px 150px 36px 36px', background: 'linear-gradient(160deg, rgba(255,255,255,.85), rgba(255,255,255,.35))', boxShadow: '0 30px 60px -30px rgba(27,17,64,.25)' }} />
      <div style={{ position: 'absolute', left: 700, top: 300, width: 260, height: 14, borderRadius: 7, background: 'rgba(109,74,255,.18)' }} />
      {[
        [720, 44, 90, C.pink],
        [780, 40, 120, '#FFE58A'],
        [836, 46, 76, C.lilac],
        [896, 38, 104, '#FFFFFF'],
      ].map(([x, bw, bh, col], i) => (
        <div key={i} style={{ position: 'absolute', left: x as number, top: 300 - (bh as number), width: bw as number, height: bh as number, borderRadius: 14, background: col as string, opacity: 0.85 }} />
      ))}
      <Glow x={500} y={700} r={420} color="rgba(255,255,255,.7)" />
      <Phone w={460} screen="#FFFFFF" style={{ left: 270, top: 250 + Math.sin(t * 2) * 8 + buzz, transform: `rotate(${2 + Math.sin(t * 1.5) * 0.8}deg)` }}>
        <AppTop title="Agenda" sub="Hoje · sábado" right={<div style={{ width: 54, height: 54, borderRadius: '50%', background: C.soft, display: 'grid', placeItems: 'center', fontSize: 28, color: C.primary, fontWeight: 700 }}>+</div>} />
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: AGENDA_TOP + i * HOUR }}>
            <div style={{ position: 'absolute', left: 22, top: -12, fontSize: 19, fontWeight: 600, color: '#9A96AE' }}>{String(8 + i).padStart(2, '0')}:00</div>
            <div style={{ position: 'absolute', left: 92, right: 0, top: 0, height: 1.5, background: C.line }} />
          </div>
        ))}
        <AgendaBlock from={8.5} to={9.25} who="Carla" what="Manicure" tint="#FFE4EE" bar={C.pink} />
        <AgendaBlock from={12} to={13} who="Júlia" what="Escova" tint="#FFF3D6" bar="#F2A93B" />
        <div style={{ position: 'absolute', left: 0, right: 0, top: AGENDA_TOP + 2 * HOUR - 4 }}>
          <div style={{ position: 'absolute', left: 96, right: 18, top: 0, height: 1.5 * HOUR, borderRadius: 22, boxShadow: `0 0 0 ${4 + 14 * ring}px rgba(109,74,255,${0.35 * (1 - ring)})`, opacity: ring > 0 && ring < 1 ? 1 : 0 }} />
        </div>
        <AgendaBlock
          from={10}
          to={11.5}
          who={name}
          what={service}
          tint={C.soft}
          bar={C.primary}
          style={{ transform: `scale(${slot})`, transformOrigin: '0% 50%', opacity: slot > 0 ? 1 : 0, boxShadow: `inset 6px 0 0 ${C.primary}, 0 16px 30px -14px rgba(109,74,255,.6)` }}
        />
        <div style={{ position: 'absolute', left: 86, right: 0, top: AGENDA_TOP + 1.35 * HOUR, height: 3, background: C.rose }}>
          <div style={{ position: 'absolute', left: -6, top: -5, width: 13, height: 13, borderRadius: '50%', background: C.rose }} />
        </div>
      </Phone>
      {/* Aviso que desce, igual à notificação do app. */}
      <Glass style={{ left: 50, top: 50, width: 900, display: 'flex', alignItems: 'center', gap: 22, transform: `translateY(${(1 - banner) * -260}px) translateX(${buzz}px)`, opacity: banner }}>
        <MiniBolha size={84} />
        <div style={{ lineHeight: 1.2, flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: C.primary, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>
            Novo agendamento<span style={{ color: '#9A96AE', letterSpacing: 0, textTransform: 'none' }}>agora</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 36 }}>
            {name} · {service}
          </div>
          <div style={{ fontSize: 27, color: C.muted }}>{when}</div>
        </div>
      </Glass>
    </Scene>
  );
};

/** Lembrete: a conversa no WhatsApp com a mensagem automática, a cliente confirma e a agenda marca "confirmado". */
const ReminderScene: React.FC<WorldProps> = ({ t, name, when, place, message, reply }) => {
  const msg = backOut(seg(t, 0.25, 0.35));
  const typing = t > 0.65 && t < 1.0;
  const rep = backOut(seg(t, 1.0, 0.35));
  const read = t > 1.45;
  const chip = backOut(seg(t, 1.25, 0.4));
  const tag = outExpo(seg(t, 0.05, 0.35));
  return (
    <Scene background="linear-gradient(170deg, #EFEAFF 0%, #C9BCFF 100%)">
      <Glow x={160} y={260} r={260} color="rgba(255,255,255,.75)" />
      <Glow x={880} y={900} r={300} color="rgba(255,143,177,.35)" />
      <Phone w={460} screen="#F2EEFF" style={{ left: 270, top: 230 + Math.sin(t * 2) * 8, transform: `rotate(${-2 + Math.sin(t * 1.5) * 0.8}deg)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 160, background: '#FFFFFF', boxShadow: '0 6px 20px -12px rgba(27,17,64,.3)' }}>
          <div style={{ position: 'absolute', left: 22, top: 74, display: 'flex', alignItems: 'center', gap: 16 }}>
            <MiniBolha size={62} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 27 }}>{place}</div>
              <div style={{ fontSize: 19, fontWeight: 600, color: '#22B573' }}>online</div>
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', left: '50%', top: 186, transform: 'translateX(-50%)', padding: '6px 18px', borderRadius: 99, background: 'rgba(255,255,255,.8)', fontSize: 18, fontWeight: 700, color: C.muted }}>hoje</div>
        <div style={{ position: 'absolute', left: 20, top: 240, maxWidth: 360, padding: '16px 20px 12px', borderRadius: 26, borderTopLeftRadius: 8, background: '#FFFFFF', boxShadow: '0 10px 22px -12px rgba(27,17,64,.3)', transform: `scale(${msg})`, transformOrigin: '0% 0%', opacity: msg > 0 ? 1 : 0 }}>
          <div style={{ fontSize: 24, lineHeight: 1.3, color: INK }}>{message}</div>
          <div style={{ textAlign: 'right', fontSize: 16, color: '#9A96AE', marginTop: 4 }}>18:00</div>
        </div>
        {typing ? (
          <div style={{ position: 'absolute', right: 20, top: 520, padding: '18px 22px', borderRadius: 24, background: C.okBg, display: 'flex', gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: '#6FBF95', transform: `translateY(${-6 * hump(((t * 2.6 + i * 0.22) % 1) * 1.4)}px)` }} />
            ))}
          </div>
        ) : null}
        <div style={{ position: 'absolute', right: 20, top: 520, padding: '14px 20px 10px', borderRadius: 26, borderTopRightRadius: 8, background: C.okBg, boxShadow: '0 10px 22px -12px rgba(27,17,64,.3)', transform: `scale(${rep})`, transformOrigin: '100% 0%', opacity: rep > 0 ? 1 : 0 }}>
          <div style={{ fontWeight: 700, fontSize: 30, color: INK }}>{reply}</div>
          <div style={{ textAlign: 'right', fontSize: 18, fontWeight: 700, color: read ? '#34B7F1' : '#9A96AE' }}>18:02 ✓✓</div>
        </div>
      </Phone>
      <Glass style={{ left: 40, top: 110 + Math.sin(t * 1.8) * 8, display: 'flex', alignItems: 'center', gap: 14, padding: '16px 24px', transform: `translateX(${(1 - tag) * -120}px)`, opacity: tag }}>
        <div style={{ width: 46, height: 46, borderRadius: 14, background: C.soft, color: C.primary, display: 'grid', placeItems: 'center', fontSize: 26 }}>⏰</div>
        <div style={{ fontWeight: 700, fontSize: 25, lineHeight: 1.15 }}>
          Lembrete automático
          <div style={{ fontSize: 20, fontWeight: 600, color: C.muted }}>1 dia antes</div>
        </div>
      </Glass>
      <Glass style={{ left: 560, top: 860 + Math.sin(t * 2.1) * 8, width: 400, display: 'flex', alignItems: 'center', gap: 18, transform: `scale(${chip})`, transformOrigin: '50% 0%', opacity: chip > 0 ? 1 : 0 }}>
        <Check size={56} />
        <div style={{ fontWeight: 700, fontSize: 29, lineHeight: 1.15 }}>
          Confirmado
          <div style={{ fontSize: 23, fontWeight: 600, color: C.muted }}>
            {name} · {when}
          </div>
        </div>
      </Glass>
    </Scene>
  );
};

/** Comprovante: o Pix chega, a leitura desce por ele e cada linha é conferida antes de o sinal ser confirmado. */
const ReceiptScene: React.FC<WorldProps> = ({ t, name, place, deposit, when }) => {
  const drop = outExpo(seg(t, 0.1, 0.5));
  const scan = inOut(seg(t, 0.75, 1.35));
  const chip = backOut(seg(t, 2.4, 0.4));
  const rows = [
    ['Valor', deposit],
    ['Para', place],
    ['Data', 'hoje · 14:07'],
  ];
  return (
    <Scene background="linear-gradient(170deg, #FFF6D8 0%, #FFD9E6 100%)">
      <Glow x={200} y={240} r={300} color="rgba(255,255,255,.8)" />
      <Glow x={860} y={880} r={340} color="rgba(142,115,255,.3)" />
      <div style={{ position: 'absolute', left: 170, top: 90 + Math.sin(t * 1.8) * 7, width: 660, height: 740, borderRadius: 48, overflow: 'hidden', background: '#FFFFFF', boxShadow: SHADOW, transform: `translateY(${(1 - drop) * -900}px) rotate(${lerp(-9, -2, drop)}deg)` }}>
        <div style={{ height: 190, background: C.soft, display: 'flex', alignItems: 'center', gap: 26, padding: '0 44px' }}>
          <div style={{ width: 92, height: 92, borderRadius: 28, background: C.primary, color: '#FFFFFF', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 38 }}>Pix</div>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 700, fontSize: 40 }}>Comprovante</div>
            <div style={{ fontSize: 29, color: C.muted }}>enviado por {name}</div>
          </div>
        </div>
        {rows.map(([label, value], i) => {
          const at = 1.2 + i * 0.4;
          const ok = backOut(seg(t, at, 0.3));
          return (
            <div key={label} style={{ position: 'absolute', left: 28, right: 28, top: 214 + i * 168, height: 150, borderRadius: 30, padding: '0 22px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: t > at ? '#E9F9F0' : '#FFFFFF' }}>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 29, fontWeight: 600, color: C.muted }}>{label}</div>
                <div style={{ fontSize: 50, fontWeight: 700 }}>{value}</div>
              </div>
              <div style={{ transform: `scale(${ok})`, opacity: ok > 0 ? 1 : 0 }}>
                <Check size={76} />
              </div>
            </div>
          );
        })}
        {scan > 0 && scan < 1 ? (
          <div style={{ position: 'absolute', left: 0, right: 0, top: lerp(60, 700, scan), height: 150, background: 'linear-gradient(180deg, transparent, rgba(109,74,255,.28))', borderBottom: `6px solid ${C.primary}` }} />
        ) : null}
      </div>
      <Glass style={{ left: 120, top: 890 + Math.sin(t * 2.1) * 6, width: 760, display: 'flex', alignItems: 'center', gap: 26, transform: `scale(${chip})`, transformOrigin: '50% 0%', opacity: chip > 0 ? 1 : 0 }}>
        <Check size={84} />
        <div style={{ fontWeight: 700, fontSize: 46, lineHeight: 1.15 }}>
          Sinal confirmado
          <div style={{ fontSize: 32, fontWeight: 600, color: C.muted }}>
            {name} · {when}
          </div>
        </div>
      </Glass>
    </Scene>
  );
};

/** Porta do salão: no horário a porta abre, saem corações e o app marca a chegada. Sem personagens (pedido do Fernando). */
const DoorWorld: React.FC<WorldProps> = ({ t, place, clock, name, service }) => {
  const open = outExpo(seg(t, 0.55, 0.4));
  const push = 1 + 0.06 * seg(t, 0, 2.4);
  const chip = backOut(seg(t, 0.85, 0.35));
  return (
    <>
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(560 700) scale(${push}) translate(-560 -700)`}>
        <rect width={WORLD_W} height={WORLD_H} fill="#FFE9F1" />
        <rect x={370} y={150} width={640} height={790} fill="#CFC2FF" {...line} />
        <rect x={470} y={200} width={420} height={116} rx={26} fill={INK} />
        <text x={680} y={278} textAnchor="middle" fontFamily={TITLE} fontWeight={700} fontSize={58} fill="#FFE58A">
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
          <text x={0} y={16} textAnchor="middle" fontFamily={TITLE} fontWeight={700} fontSize={42} fill={INK}>
            {clock}
          </text>
        </g>
        <rect x={560} y={580} width={200} height={360} fill={C.night} {...line} />
        <g transform={`translate(560 0) scale(${1 - 0.8 * open} 1) translate(-560 0)`}>
          <rect x={560} y={580} width={200} height={360} fill={C.eye} {...line} />
          <rect x={590} y={610} width={140} height={170} rx={14} fill="#E9E2FF" {...line} />
          <circle cx={735} cy={800} r={10} fill="#FFE58A" />
        </g>
        <rect x={810} y={600} width={160} height={200} fill="#E9E2FF" {...line} />
        <ellipse cx={890} cy={740} rx={30} ry={54} fill="#2FA36B" {...line} />
        <rect y={940} width={WORLD_W} height={WORLD_H - 940} fill="#B9A6FF" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 7 }, (_, i) => {
          const p = seg(t, 0.75 + i * 0.09, 1);
          return p > 0 ? <Heart key={i} x={660 + Math.sin(i * 2.4) * 200 * p} y={620 - 320 * p} s={1.8 * backOut(seg(t, 0.75 + i * 0.09, 0.3))} color={i % 2 ? C.pink : C.rose} opacity={1 - p * p} /> : null;
        })}
      </g>
    </svg>
    <Glass style={{ left: 120, top: 700 + Math.sin(t * 2.1) * 6, width: 760, display: 'flex', alignItems: 'center', gap: 22, transform: `scale(${chip})`, transformOrigin: '50% 100%', opacity: chip > 0 ? 1 : 0 }}>
      <Check size={64} />
      <div style={{ fontWeight: 700, fontSize: 34, lineHeight: 1.15 }}>
        {name} chegou · {clock}
        <div style={{ fontSize: 26, fontWeight: 600, color: C.muted }}>{service}</div>
      </div>
    </Glass>
    </>
  );
};

export const KIN_WORLDS = ['sofa', 'salao', 'lembrete', 'comprovante', 'chegada'] as const;

export const bubblyKinWorldSchema = z.object({
  variant: z.enum(KIN_WORLDS).default('sofa').describe('sofa = cliente marca à noite; salao = aviso chega no meio do atendimento; lembrete = WhatsApp na rua; comprovante = o Pix do sinal é lido e conferido linha a linha; chegada = cliente chega no horário'),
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
  deposit: z.string().default('R$ 30,00').describe('Valor do sinal na cena "comprovante"'),
  pace,
});

export const BubblyKinWorld: React.FC<z.infer<typeof bubblyKinWorldSchema> & BaseMotionProps> = (props) => {
  const { variant, sub, word, bg: background } = props;
  const t = useTime();
  const pal = PALETTE[background];
  const enter = outExpo(seg(t, 0, 0.3));
  const world = { ...props, t: t * props.pace };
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
          // Cenas novas flutuam com sombra macia; a da chegada ainda é o mini-mundo desenhado, com contorno.
          border: variant === 'chegada' ? `7px solid ${INK}` : 'none',
          boxShadow: variant === 'chegada' ? 'none' : SHADOW,
          boxSizing: 'border-box',
          transform: `translateY(${(1 - enter) * 900}px)`,
          filter: motionBlur('y', 56 * (1 - enter)),
        }}
      >
        {variant === 'sofa' ? <SofaScene {...world} /> : variant === 'salao' ? <SalonScene {...world} /> : variant === 'lembrete' ? <ReminderScene {...world} /> : variant === 'comprovante' ? <ReceiptScene {...world} /> : <DoorWorld {...world} />}

      </div>
    </Board>
  );
};

/* -------------------------------------------- fechamento: a Bolha desce */

export const bubblyKinEndSchema = z.object({
  question: z.string().default('E a sua agenda?'),
  // CTA padrão da skill bubbly-reels.
  cta: z.string().default('Comente BUBBLY').describe('Texto do botão final'),
  handle: z.string().default('ou link na bio · @bubbly.agent').describe('Perfil ou site embaixo do botão'),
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
        <div style={{ position: 'absolute', left: 700, top: 470, padding: '18px 34px', borderRadius: 40, background: '#FFFFFF', border: `5px solid ${INK}`, fontFamily: TITLE, fontWeight: 700, fontSize: 64, transform: `rotate(-6deg) scale(${backOut(seg(t, 0.85, 0.3))})`, transformOrigin: '0% 100%' }}>
          {bubble}
        </div>
      ) : null}
      {/* Bloco termina antes de y=1540: os 380 px de baixo ficam para os botões do Instagram. */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 860, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <WordByWord text={question} t={t} color={pal.sub} size={62} delay={0.9} />
        <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 200, lineHeight: 1, letterSpacing: '-.045em', color: C.primary, transform: `scale(${brand})`, opacity: brand > 0 ? 1 : 0 }}>bubbly</div>
        <div style={{ position: 'relative', marginTop: 30, padding: '30px 70px', borderRadius: 99, background: INK, color: '#FFFFFF', fontWeight: 700, fontSize: 60, transform: `scale(${backOut(seg(t, 1.6, 0.35))})` }}>
          {cta}
          {/* Traço desenhado (E16) embaixo do botão. */}
          <svg width={460} height={60} viewBox="0 0 460 60" style={{ position: 'absolute', left: '50%', bottom: -70, marginLeft: -230, overflow: 'visible' }}>
            <path d="M10 30 Q120 5 230 30 T450 26" fill="none" stroke="#FFE58A" strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - underline} />
          </svg>
        </div>
        <div style={{ marginTop: 56, fontWeight: 700, fontSize: 44, color: pal.sub, opacity: seg(t, 2.1, 0.3) }}>{handle}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1720, textAlign: 'center', fontWeight: 600, fontSize: 28, color: pal.sub, opacity: 0.75 * seg(t, 2.3, 0.3) }}>Produzido pela WebCode</div>
    </Board>
  );
};
