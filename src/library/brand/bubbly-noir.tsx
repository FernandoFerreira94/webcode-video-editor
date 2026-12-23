import React from 'react';
import { AbsoluteFill, Img, random, staticFile } from 'remotion';
import { z } from 'zod';
import type { BaseMotionProps } from '../core/style-context';
import { fontFamily } from '../type/fonts';
import { Bolha, BOLHA_RATIO } from './Bolha';
import { Board, backOut, hump, inOut, lerp, outExpo, seg, useTime } from './bubbly-kinetic';
import { BUBBLY as C } from './colors';
import { NoirPhone, type PhoneTimes, type Shot } from './noir-phone';

/**
 * Estilo "suspense" da Bubbly: tudo preto e uma luz por vez. Vermelho de letreiro enquanto há dúvida,
 * ciano de tela quando alguém trabalha no escuro e o lavanda da marca só na revelação da Bolha.
 * As ações caem na grade da música: `beat` é o primeiro tempo forte dentro da cena e `bar` é o compasso.
 */
const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');

const NIGHT = '#07080C';
const BONE = '#F3EEE6';
const RED = '#FF4A3D';
const CYAN = '#4FE3E0';

export const NOIR_SCENES = ['salao', 'letreiro', 'aparelho', 'legenda', 'revelacao'] as const;

export const bubblyNoirSchema = z.object({
  variant: z
    .enum(NOIR_SCENES)
    .default('aparelho')
    .describe('salao = o salão 3D à noite, onde o celular acende sozinho; letreiro = o neon ABERTO apaga; aparelho = a conversa e o Pix em telas reais do Bubbly; legenda = só as frases, por cima de outra peça; revelacao = olhos no escuro, a luz acende e a Bolha assina o vídeo'),
  lines: z
    .array(z.object({ text: z.string(), at: z.number().min(0), highlight: z.string().default('') }))
    .default([
      { text: 'E o celular acendeu.', at: 0, highlight: 'acendeu.' },
      { text: 'Alguém lembrou a Ana.', at: 1, highlight: 'lembrou' },
      { text: 'Leu a resposta.', at: 1.5, highlight: 'Leu' },
      { text: 'E conferiu o Pix.', at: 2, highlight: 'conferiu' },
    ])
    .describe('Frases no alto; `at` em compassos depois do primeiro tempo forte e `highlight` é a palavra colorida'),
  sign: z.string().default('ABERTO').describe('Palavra do letreiro de neon'),
  place: z.string().default('Studio Aurora'),
  entry: z.enum(['luzes', 'camera', 'fora']).default('luzes').describe('Como o salão aparece: luzes = de dentro, as lâmpadas apagam uma a uma; camera = câmera de segurança; fora = da calçada, pela porta de vidro'),
  clock: z.string().default('20:47').describe('Hora do celular. O Bubbly não manda mensagem depois das 21h'),
  date: z.string().default('terça-feira, 12 de janeiro'),
  alerts: z
    .array(z.object({ title: z.string(), body: z.string() }))
    .max(3)
    .default([
      { title: 'Novo agendamento pelo link', body: 'Novo agendamento pelo link: Larissa, quarta 16h' },
      { title: 'Camila confirmou o horário', body: 'Confirmado! Até amanhã' },
      { title: 'Vanessa pagou o sinal 💜', body: 'R$ 20,00 por Pix. Manicure amanhã às 17:30 confirmado.' },
    ])
    .describe('Avisos que chegam na tela bloqueada, do primeiro ao último, com os textos que o Bubbly manda (inbound.ts, book.ts e payments/notify.ts)'),
  cta: z.string().default('Comente BUBBLY').describe('Botão da revelação'),
  handle: z.string().default('ou link na bio · @bubbly.agent'),
  beat: z.number().min(-4).default(0).describe('Segundo do primeiro tempo forte dentro da cena; negativo quando a cena entra depois dele'),
  bar: z.number().min(1).max(4).default(3.2).describe('Duração do compasso, em segundos'),
});
type Props = z.infer<typeof bubblyNoirSchema>;
type SceneProps = Props & { t: number; at: (bars: number) => number };

const abs = (style: React.CSSProperties): React.CSSProperties => ({ position: 'absolute', ...style });

/** Frase de filme: cada palavra acende saindo do desfoque e a frase inteira apaga antes da próxima. */
const Captions: React.FC<SceneProps & { color: string }> = ({ lines, t, at, color }) => (
  <>
    {lines.map((line, i) => {
      const from = at(line.at);
      const next = lines[i + 1];
      const out = next ? seg(t, at(next.at) - 0.22, 0.2) : 0;
      if (t < from || out >= 1) return null;
      return (
        <div key={i} style={abs({ left: 90, right: 90, top: 268, height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 1 - out })}>
          <div style={{ textAlign: 'center', textWrap: 'balance', fontWeight: 700, fontSize: 92, lineHeight: 1.12, letterSpacing: '-.02em', color: BONE }}>
            {line.text.split(' ').map((word, j) => {
              const p = outExpo(seg(t, from + j * 0.09, 0.55));
              const hot = word === line.highlight;
              return (
                <span key={j} style={{ display: 'inline-block', margin: '0 .13em', opacity: p, filter: p < 1 ? `blur(${(1 - p) * 16}px)` : undefined, transform: `translateY(${(1 - p) * 22}px)`, color: hot ? color : undefined, textShadow: hot ? `0 0 44px ${color}88` : undefined }}>
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      );
    })}
  </>
);

/** Poeira que só aparece dentro da luz. */
const Dust: React.FC<{ t: number; color: string; amount: number }> = ({ t, color, amount }) => (
  <>
    {Array.from({ length: 34 }, (_, i) => {
      const size = 2 + random(`nd${i}`) * 5;
      const y = (random(`ny${i}`) * 1300 - t * (10 + random(`nv${i}`) * 22) + 2600) % 1300;
      const x = 90 + random(`nx${i}`) * 900 + Math.sin(t * 0.5 + i) * 24;
      return <div key={i} style={abs({ left: x, top: 420 + y, width: size, height: size, borderRadius: 9, background: color, opacity: amount * 0.5 * hump(y / 1300) * (0.4 + 0.6 * random(`no${i}`)) })} />;
    })}
  </>
);

const Vignette = () => <AbsoluteFill style={{ background: 'radial-gradient(75% 62% at 50% 54%, transparent 45%, rgba(2,3,6,.82) 100%)' }} />;

/* ---------------------------------------------------------------- letreiro */

/** Falha de neon: três piscadas curtas e apaga. Poucas de propósito, para não incomodar quem é sensível à luz. */
const neonFail = (x: number) => (x < 0 ? 1 : x < 0.07 ? 0.25 : x < 0.2 ? 0.9 : x < 0.28 ? 0.15 : x < 0.42 ? 0.6 : 0.6 * (1 - seg(x, 0.42, 0.25)));

const SignScene: React.FC<SceneProps> = (p) => {
  const { t, sign, place } = p;
  const on = neonFail(t - p.at(0));
  const push = 1 + 0.018 * t;
  const tube = lerp(0, 1, on);
  // O resto da luz é a da rua, que entra fraca depois que o neon morre.
  const street = seg(t, p.at(0) + 0.5, 1.2);
  const size = Math.min(230, 1000 / Math.max(4, sign.length));
  return (
    <>
      <div style={abs({ inset: 0, transform: `scale(${push})`, transformOrigin: '50% 48%' })}>
        <div style={abs({ inset: -200, background: `radial-gradient(48% 34% at 50% 47%, rgba(255,74,61,${0.42 * on}), rgba(120,16,20,${0.26 * on}) 50%, transparent 100%)` })} />
        <div style={abs({ inset: -200, opacity: street, background: 'linear-gradient(118deg, transparent 38%, rgba(96,122,160,.17) 46%, rgba(96,122,160,.1) 58%, transparent 66%)' })} />
        {/* Porta de vidro com o nome do salão. */}
        <div style={abs({ left: 130, top: 560, width: 820, height: 1500, borderRadius: 18, border: '14px solid #14161D', borderBottom: 0, background: 'linear-gradient(125deg, rgba(255,255,255,.05), transparent 32%, rgba(255,255,255,.025) 60%, transparent)', boxShadow: `inset 0 0 120px rgba(255,74,61,${0.12 * on})` })} />
        <div style={abs({ left: 854, top: 1160, width: 20, height: 260, borderRadius: 12, background: `linear-gradient(90deg, #2A2E39, ${on > 0.4 ? '#7A3A38' : '#3E4554'}, #14161D)` })} />
        <div style={abs({ left: 0, right: 0, top: 1230, textAlign: 'center', fontWeight: 600, fontSize: 50, letterSpacing: '.08em', color: BONE, opacity: 0.2 + 0.4 * on })}>{place}</div>
        {/* Fios e a placa. */}
        {[300, 780].map((x) => (
          <div key={x} style={abs({ left: x, top: 570, width: 4, height: 205, background: '#20232C' })} />
        ))}
        <div style={abs({ left: 165, top: 770, width: 750, height: 330, borderRadius: 60, boxSizing: 'border-box', border: `9px solid ${on > 0.02 ? `rgba(255,${lerp(60, 150, tube)},${lerp(55, 135, tube)},${0.25 + 0.75 * tube})` : '#331719'}`, boxShadow: `0 0 ${70 * tube}px rgba(255,74,61,${0.8 * tube}), inset 0 0 ${60 * tube}px rgba(255,74,61,${0.55 * tube})`, display: 'grid', placeItems: 'center' })}>
          <span style={{ fontWeight: 700, fontSize: size, letterSpacing: '.03em', color: `rgb(${lerp(58, 255, tube)},${lerp(26, 226, tube)},${lerp(28, 216, tube)})`, textShadow: tube > 0.02 ? `0 0 14px rgba(255,120,104,${tube}), 0 0 60px rgba(255,74,61,${tube}), 0 0 130px rgba(255,74,61,${0.8 * tube})` : undefined }}>{sign}</span>
        </div>
        {/* Reflexo no chão molhado. */}
        <div style={abs({ left: 190, top: 1560, width: 700, height: 300, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,74,61,${0.4 * on}), transparent)`, filter: 'blur(18px)' })} />
      </div>
      <Vignette />
      <Captions {...p} color={RED} />
    </>
  );
};

/* ------------------------------------------------------------------- salao */

const SALON = 'cenas/salao-noite';
const PHONE_AT = { luzes: [55.8, 65.6], camera: [39.7, 46.6], fora: [50, 68.9] } as const;

/** Salão 3D feito no Blender (cenarios-3d/scripts/salao_noite.py): uma foto por luz, somadas aqui. Assim cada lâmpada apaga na batida sem renderizar vídeo. */
const SalonScene: React.FC<SceneProps> = (p) => {
  const { t, at, entry, clock } = p;
  const off = (bars: number) => neonFail(t - at(bars) + 0.2);
  const wake = outExpo(seg(t, at(1), 0.35));
  const dive = inOut(seg(t, at(1) + 0.2, 0.9));
  const [fx, fy] = PHONE_AT[entry];
  const cctv = entry === 'camera';
  const lamps = cctv || entry === 'fora' ? [off(0), off(0), off(0)] : [off(0), off(0.125), off(0.25)];
  const layers: Array<[string, number]> = [
    ['rua', 1],
    ['luz-1', lamps[0]],
    ['luz-2', lamps[1]],
    ['luz-3', lamps[2]],
    ['celular', wake * (0.88 + 0.12 * hump(((t - at(1)) / 0.8) % 1))],
  ];
  if (entry === 'fora') layers.push(['neon', off(0.25)]);
  const zoom = 1 + 0.012 * t + (cctv ? (t > at(1) + 0.32 ? 1.9 : 0) : 1.5 * dive * dive);
  const jitter = cctv ? (random(`cj${Math.floor(t * 12)}`) - 0.5) * 3 : 0;
  return (
    <>
      <div style={abs({ inset: 0, transformOrigin: `${fx}% ${fy}%`, transform: `translateX(${jitter}px) scale(${zoom})`, filter: cctv ? 'grayscale(1) contrast(1.12) brightness(1.25) sepia(.35) hue-rotate(95deg) saturate(.75)' : undefined })}>
        {layers.map(([name, amount]) => (amount > 0.003 ? <Img key={name} src={staticFile(`${SALON}/${entry}-${name}.jpg`)} style={abs({ inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: amount, mixBlendMode: name === 'rua' ? undefined : 'screen' })} /> : null))}
      </div>
      {cctv ? <CctvFrame t={t} clock={clock} glitch={t > at(1) - 0.12 && t < at(1) + 0.1} /> : null}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(4,5,9,.9), rgba(4,5,9,${lerp(0.55, 0.92, dive)}) 26%, transparent 38%, transparent 78%, rgba(4,5,9,.6))` }} />
      <Captions {...p} color={t < at(1) - 0.1 ? RED : CYAN} />
    </>
  );
};

const CctvFrame: React.FC<{ t: number; clock: string; glitch: boolean }> = ({ t, clock, glitch }) => {
  const label: React.CSSProperties = { fontFamily: fontFamily('inter'), fontWeight: 700, fontSize: 36, color: '#E6F2EA', letterSpacing: '.04em', textShadow: '0 2px 6px #000' };
  const sec = String(Math.min(59, 48 + Math.floor(t))).padStart(2, '0');
  return (
    <>
      <AbsoluteFill style={{ background: 'repeating-linear-gradient(180deg, rgba(0,0,0,.26) 0 2px, transparent 2px 5px)' }} />
      <div style={abs({ left: 0, right: 0, top: ((t * 260) % 2300) - 300, height: 220, background: 'linear-gradient(180deg, transparent, rgba(220,255,235,.07), transparent)' })} />
      {glitch ? [0, 1, 2].map((i) => <div key={i} style={abs({ left: 0, right: 0, top: 1920 * random(`cg${i}${Math.floor(t * 30)}`), height: 5 + 26 * random(`ch${i}${Math.floor(t * 30)}`), background: 'rgba(225,255,240,.2)' })} />) : null}
      <div style={abs({ left: 70, top: 1560, ...label, display: 'flex', alignItems: 'center', gap: 16 })}>
        <span style={{ width: 24, height: 24, borderRadius: 20, background: RED, opacity: t % 1 < 0.6 ? 1 : 0.15 }} /> REC
      </div>
      <div style={abs({ left: 70, top: 1618, ...label })}>CÂMERA 2 · SALÃO</div>
      <div style={abs({ right: 70, top: 1618, ...label })}>{clock}:{sec}</div>
    </>
  );
};

/* ---------------------------------------------------------------- aparelho */

/** A câmera entra na tela para ler a conversa, desce até o comprovante e fecha no card com o sinal pago. */
const PhoneScene: React.FC<SceneProps> = (p) => {
  const { t, at, clock, date, alerts } = p;
  const lit = outExpo(seg(t, at(0), 0.7));
  const times: PhoneTimes = { wake: at(0), alerts: [at(0.25) - 0.1, at(0.4375), at(0.625)], unlock: at(1) - 0.35, reminder: at(1) + 0.3, reply: at(1.5), pix: at(2) - 0.12, proof: at(2) + 0.35, received: at(2.25), agenda: at(2.625) };
  // No corte o aparelho aparece inteiro e a câmera já chega perto, para dar tempo de ler os avisos.
  const come = inOut(seg(t, at(0.25), 0.75));
  const far = { s: lerp(1.6, 2.08, come), fx: 196, fy: lerp(410, 362, come), cy: 1190 };
  const near = { s: 2.12, fx: 196, fy: 436, cy: 1190 };
  const pix = { s: 2.12, fx: 196, fy: 530, cy: 1190 };
  const card = { s: 2.5, fx: 212, fy: 430, cy: 1090 };
  const legs = [inOut(seg(t, at(1) - 0.2, 0.7)), inOut(seg(t, at(2) - 0.2, 0.6)), inOut(seg(t, at(2.625), 0.6))];
  const mix = (k: keyof Shot) => lerp(lerp(lerp(far[k], near[k], legs[0]), pix[k], legs[1]), card[k], legs[2]);
  const shot: Shot = { s: mix('s') * (1 + 0.006 * (t - at(0))), fx: mix('fx'), fy: mix('fy'), cy: mix('cy') + Math.sin(t * 1.3) * 5 };
  const turn = lerp(lerp(-19, -9, come), 0, legs[0]) + 5 * legs[1] * (1 - legs[2]) + Math.sin(t * 0.8) * 1.6;
  const tilt = lerp(lerp(7, 3, come), 0, legs[0]) + Math.cos(t * 0.7) * 1.2;
  return (
    <>
      {/* A tela é a única luz do salão. */}
      <AbsoluteFill style={{ opacity: lit, background: 'radial-gradient(64% 46% at 50% 60%, rgba(98,150,190,.34), rgba(30,58,96,.22) 55%, transparent 100%)' }} />
      <Dust t={t} color="#CFE6FF" amount={lit * 0.8} />
      <NoirPhone t={t} at={times} shot={shot} turn={turn} tilt={tilt} lit={lit} data={{ clock, date, alerts }} />
      {/* A frase mora no escuro: a luz do aparelho morre antes de chegar nela. */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #07080C 0, #07080C 25%, rgba(7,8,12,.7) 27.5%, transparent 31%, transparent 86%, rgba(7,8,12,.7))' }} />
      <Captions {...p} color={CYAN} />
    </>
  );
};

/* --------------------------------------------------------------- revelação */

const BOLHA = 620;
/** Centro de cada olho no desenho da Bolha (viewBox 340x305 a partir de 70,95). */
const eyeAt = (cx: number) => ({ x: ((cx - 70) / 340) * BOLHA, y: ((254 - 95) / 305) * BOLHA * BOLHA_RATIO });

/** Compassos da cena: 0 = pergunta no escuro; 0,5 = olhos abrem; 1 = a luz acende; 2 = assinatura. */
const RevealScene: React.FC<SceneProps> = (p) => {
  const { t, at, cta, handle } = p;
  const open = outExpo(seg(t, at(0.5), 0.22)) * (1 - hump(seg(t, at(0.75), 0.2)));
  const glance = 16 * (inOut(seg(t, at(0.5) + 0.35, 0.3)) - 2 * inOut(seg(t, at(0.75) + 0.05, 0.35)) + inOut(seg(t, at(1) - 0.2, 0.2)));
  const light = outExpo(seg(t, at(1), 0.45));
  const sign = inOut(seg(t, at(2) - 0.15, 0.6));
  const jump = backOut(seg(t, at(1), 0.5));
  const brand = seg(t, at(2) + 0.25, 0.12) * (t > at(2) + 0.42 && t < at(2) + 0.5 ? 0.35 : 1);
  const top = lerp(810, 460, sign);
  const scale = lerp(1, 0.62, sign) * (1 + 0.05 * (jump - light));
  return (
    <>
      {/* Um refletor só, de cima. */}
      <div style={abs({ left: -200, right: -200, top: -100, height: 1700, opacity: light, filter: 'blur(26px)' })}>
        {/* O desfoque fica no pai: no mesmo elemento, o recorte deixaria a borda do facho dura. */}
        <div style={abs({ inset: 0, background: 'linear-gradient(180deg, rgba(185,166,255,.62), rgba(142,115,255,.16) 88%, transparent)', clipPath: 'polygon(46% 0, 54% 0, 88% 100%, 12% 100%)' })} />
      </div>
      <AbsoluteFill style={{ opacity: light, background: `radial-gradient(52% 32% at 50% ${lerp(56, 36, sign)}%, rgba(142,115,255,.6), rgba(70,38,150,.24) 58%, transparent 100%)` }} />
      <Dust t={t} color="#E3DAFF" amount={light} />
      <div style={abs({ left: 540 - BOLHA / 2, top, width: BOLHA, transform: `scale(${scale})`, transformOrigin: '50% 40%' })}>
        <div style={abs({ left: 60, right: 60, top: BOLHA * BOLHA_RATIO + 6, height: 70, borderRadius: '50%', opacity: light * (1 - sign), background: 'rgba(3,2,10,.75)', filter: 'blur(16px)' })} />
        <div style={{ opacity: light }}>
          <Bolha size={BOLHA} mood={t < at(1.25) ? 'surpresa' : t < at(2.2) ? 'feliz' : 'piscadinha'} talking={t > at(1.3) && t < at(1.7)} />
        </div>
        {/* No escuro, só os olhos, no lugar exato em que a Bolha vai aparecer. */}
        {light < 1
          ? [202, 278].map((cx) => {
              const e = eyeAt(cx);
              return <div key={cx} style={abs({ left: e.x - 29 + glance, top: e.y - 46, width: 58, height: 92, borderRadius: '50%', opacity: (1 - light) * (open > 0.02 ? 1 : 0), background: 'radial-gradient(circle at 42% 34%, #FFFFFF 0 16%, #A9FBF8 34%, #4FE3E0 70%)', boxShadow: '0 0 46px rgba(79,227,224,.75)', transform: `scaleY(${open})` })} />;
            })
          : null}
      </div>
      <Vignette />
      <Captions {...p} color={t < at(1) - 0.1 ? RED : C.lilac} />
      <div style={abs({ left: 0, right: 0, top: 890, textAlign: 'center', opacity: seg(t, at(2), 0.1) })}>
        <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 210, lineHeight: 1.1, letterSpacing: '-.045em', color: `rgba(243,238,255,${brand})`, textShadow: `0 0 16px rgba(185,166,255,${brand}), 0 0 70px rgba(109,74,255,${brand}), 0 0 150px rgba(109,74,255,${brand})` }}>bubbly</div>
        <div style={{ display: 'inline-block', marginTop: 62, padding: '28px 66px', borderRadius: 99, background: BONE, color: NIGHT, fontWeight: 700, fontSize: 60, transform: `scale(${backOut(seg(t, at(2.25), 0.4))})` }}>{cta}</div>
        <div style={{ marginTop: 44, fontWeight: 600, fontSize: 44, color: '#CFC2FF', opacity: seg(t, at(2.5), 0.3) }}>{handle}</div>
      </div>
      <div style={abs({ left: 0, right: 0, top: 1720, textAlign: 'center', fontWeight: 600, fontSize: 28, color: '#CFC2FF', opacity: 0.7 * seg(t, at(2.5), 0.3) })}>Produzido pela WebCode</div>
    </>
  );
};

export const BubblyNoir: React.FC<Props & BaseMotionProps> = (props) => {
  const t = useTime();
  const scene: SceneProps = { ...props, t, at: (bars) => props.beat + bars * props.bar };
  if (props.variant === 'legenda')
    return (
      <Board background="transparent">
        <Captions {...scene} color={CYAN} />
      </Board>
    );
  const Scene = { salao: SalonScene, letreiro: SignScene, aparelho: PhoneScene, revelacao: RevealScene }[props.variant];
  return (
    <Board background={NIGHT}>
      <div style={{ fontFamily: BODY }}>
        <Scene {...scene} />
      </div>
    </Board>
  );
};
