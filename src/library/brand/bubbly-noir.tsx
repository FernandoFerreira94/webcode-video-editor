import React from 'react';
import { AbsoluteFill, random } from 'remotion';
import { z } from 'zod';
import type { BaseMotionProps } from '../core/style-context';
import { fontFamily } from '../type/fonts';
import { Bolha, BOLHA_RATIO } from './Bolha';
import { Board, backOut, hump, inOut, lerp, outExpo, seg, useTime } from './bubbly-kinetic';
import { BUBBLY as C } from './colors';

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

export const NOIR_SCENES = ['letreiro', 'aparelho', 'legenda', 'revelacao'] as const;

export const bubblyNoirSchema = z.object({
  variant: z
    .enum(NOIR_SCENES)
    .default('aparelho')
    .describe('letreiro = o neon ABERTO apaga; aparelho = o celular acende sozinho, escreve, lê e confere o Pix; legenda = só as frases, por cima de outra peça; revelacao = olhos no escuro, a luz acende e a Bolha assina o vídeo'),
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
  name: z.string().default('Ana Souza').describe('Nome da cliente'),
  message: z.string().default('Oi, Ana! Seu horário é amanhã às 9h. Confirma?').describe('Mensagem que se escreve sozinha'),
  reply: z.string().default('Confirmo! Até amanhã').describe('Resposta da cliente'),
  deposit: z.string().default('R$ 30,00').describe('Valor do sinal no comprovante'),
  cta: z.string().default('Comente BUBBLY').describe('Botão da revelação'),
  handle: z.string().default('ou link na bio · @bubbly.agent'),
  beat: z.number().min(0).default(0).describe('Segundo do primeiro tempo forte dentro da cena'),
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

/* ---------------------------------------------------------------- aparelho */

const [SW, SH] = [470, 930];

const Tick: React.FC<{ p: number }> = ({ p }) => (
  <svg width={50} height={50} viewBox="0 0 50 50" style={{ transform: `scale(${backOut(p)})`, opacity: p > 0 ? 1 : 0 }}>
    <circle cx={25} cy={25} r={24} fill={CYAN} />
    <path d="M14 26l8 8 15-17" fill="none" stroke={NIGHT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PhoneScene: React.FC<SceneProps> = (p) => {
  const { t, at, name, place, message, reply, deposit, bar } = p;
  const [sent, replied, pix] = [at(1.5) - 0.35, at(1.5), at(2)];
  const lit = outExpo(seg(t, at(0), 0.7));
  const chat = outExpo(seg(t, at(1) - 0.1, 0.5));
  const receipt = inOut(seg(t, pix - 0.1, 0.55));
  const typed = message.slice(0, Math.floor(message.length * seg(t, at(1) + 0.1, sent - at(1) - 0.25)));
  const isSent = t >= sent;
  const scan = seg(t, pix + 0.6, bar * 0.45);
  const breath = 0.86 + 0.14 * hump(((t - at(0)) / (bar / 4)) % 1);
  const turn = lerp(-26, 13, seg(t, 0, at(3))) + Math.sin(t * 0.8) * 2;
  const push = lerp(0.95, 1.07, seg(t, 0, at(3)));
  const first = name.split(' ')[0];

  const bubble: React.CSSProperties = { maxWidth: 360, padding: '18px 24px', borderRadius: 28, fontWeight: 600, fontSize: 31, lineHeight: 1.25 };
  const rows = [
    ['Valor', deposit],
    ['Para', place],
    ['Data', 'hoje · 23:47'],
  ];
  return (
    <>
      {/* A tela é a única luz do salão. */}
      <AbsoluteFill style={{ opacity: lit * breath, background: 'radial-gradient(58% 40% at 50% 55%, rgba(79,227,224,.42), rgba(18,92,104,.24) 52%, transparent 100%)' }} />
      <div style={abs({ left: -100, right: -100, top: 1500, height: 520, background: `linear-gradient(180deg, rgba(79,227,224,${0.15 * lit}), transparent 60%), #090B10`, borderTop: `2px solid rgba(79,227,224,${0.3 * lit})` })} />
      <div style={abs({ left: 240, top: 1490, width: 600, height: 190, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(150,250,248,${0.5 * lit}), transparent)`, filter: 'blur(14px)' })} />
      <Dust t={t} color="#BDFBF9" amount={lit} />

      <div style={abs({ left: 540 - SW / 2, top: 1040 - SH / 2 + Math.sin(t * 1.3) * 6, width: SW, height: SH, perspective: 1700, transform: `scale(${push})` })}>
        <div style={abs({ inset: 0, transform: `rotateY(${turn}deg)` })}>
          <div style={abs({ inset: -11, borderRadius: 75, background: 'linear-gradient(140deg, #4B5563, #11141B 34%, #1B2029 70%, #59707A)', boxShadow: `0 0 ${130 * lit}px rgba(79,227,224,${0.42 * lit * breath})` })} />
          <div style={abs({ inset: 0, borderRadius: 64, overflow: 'hidden', background: 'linear-gradient(170deg, #10262D, #0B151B 60%)' })}>
            {/* Tela de bloqueio: só o relógio. */}
            <div style={abs({ inset: 0, opacity: 1 - chat, textAlign: 'center', color: BONE })}>
              <div style={{ marginTop: 200, fontWeight: 500, fontSize: 136, letterSpacing: '-.02em' }}>23:47</div>
              <div style={{ fontWeight: 600, fontSize: 32, color: CYAN }}>ninguém no salão</div>
            </div>
            {/* Conversa. */}
            <div style={abs({ inset: 0, opacity: chat, transform: `translateY(${(1 - chat) * 90 - receipt * 80}px)` })}>
              <div style={abs({ left: 30, top: 74, display: 'flex', alignItems: 'center', gap: 18 })}>
                <div style={{ width: 66, height: 66, borderRadius: 40, background: CYAN, color: NIGHT, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 34 }}>{first[0]}</div>
                <div style={{ fontWeight: 700, fontSize: 36, color: BONE }}>{name}</div>
              </div>
              {isSent ? (
                <div style={abs({ right: 24, top: 190, ...bubble, borderBottomRightRadius: 8, background: '#176E74', color: '#FFFFFF', transform: `translateY(${(1 - outExpo(seg(t, sent, 0.35))) * 420}px)` })}>{message}</div>
              ) : null}
              {t >= replied ? (
                <div style={abs({ left: 24, top: 420, ...bubble, borderBottomLeftRadius: 8, background: BONE, color: NIGHT, transformOrigin: '0% 100%', transform: `scale(${backOut(seg(t, replied, 0.35))})` })}>{reply}</div>
              ) : null}
              <div style={abs({ left: 0, right: 0, top: 570, display: 'flex', justifyContent: 'center' })}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 26px 12px 14px', borderRadius: 50, border: `2px solid ${CYAN}`, color: CYAN, fontWeight: 700, fontSize: 30, opacity: seg(t, replied + 0.75, 0.15), transform: `scale(${backOut(seg(t, replied + 0.75, 0.35))})` }}>
                  <Tick p={seg(t, replied + 0.8, 0.3)} /> Horário confirmado
                </div>
              </div>
              {/* Campo que se escreve sozinho. */}
              <div style={abs({ left: 22, right: 22, bottom: 42, minHeight: 84, boxSizing: 'border-box', padding: '20px 26px', borderRadius: 40, background: '#16323A', border: `2px solid rgba(79,227,224,${isSent ? 0.2 : 0.75})`, fontWeight: 600, fontSize: 30, lineHeight: 1.3, color: BONE })}>
                {isSent ? <span style={{ opacity: 0.35 }}>Mensagem</span> : typed}
                {!isSent && t % 0.5 < 0.28 ? <span style={{ color: CYAN }}>|</span> : null}
              </div>
            </div>
            {/* Comprovante, lido por uma faixa de luz. */}
            <div style={abs({ inset: 0, background: '#0B151B', transform: `translateY(${(1 - receipt) * 100}%)` })}>
              <div style={abs({ left: 28, right: 28, top: 82, bottom: 60, borderRadius: 40, overflow: 'hidden', background: '#DDF5F3', color: NIGHT })}>
                <div style={{ padding: '32px 30px 0', fontWeight: 700, fontSize: 38 }}>Comprovante Pix</div>
                <div style={{ padding: '4px 30px 0', fontWeight: 600, fontSize: 28, color: '#3F6468' }}>enviado por {name}</div>
                {rows.map(([label, value], i) => (
                  <div key={label} style={abs({ left: 20, right: 20, top: 166 + i * 148, height: 130, borderRadius: 26, padding: '0 16px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FFFFFF' })}>
                    <div style={{ lineHeight: 1.2 }}>
                      <div style={{ fontWeight: 600, fontSize: 25, color: '#3F6468' }}>{label}</div>
                      <div style={{ fontWeight: 700, fontSize: 37, whiteSpace: 'nowrap' }}>{value}</div>
                    </div>
                    <Tick p={seg(scan, 0.32 + i * 0.22, 0.16)} />
                  </div>
                ))}
                <div style={abs({ left: 20, right: 20, bottom: 26, height: 116, borderRadius: 30, display: 'grid', placeItems: 'center', background: '#0E5A5F', color: '#FFFFFF', fontWeight: 700, fontSize: 36, opacity: seg(t, at(2.5) + 0.15, 0.15), transform: `scale(${backOut(seg(t, at(2.5) + 0.15, 0.4))})` })}>Sinal confirmado</div>
                {scan > 0 && scan < 1 ? <div style={abs({ left: 0, right: 0, top: lerp(-60, 640, scan), height: 150, background: 'linear-gradient(180deg, transparent, rgba(79,227,224,.55))', borderBottom: '6px solid #12A5A2' })} /> : null}
              </div>
            </div>
            <div style={abs({ left: SW / 2 - 56, top: 18, width: 112, height: 30, borderRadius: 20, background: '#000' })} />
            {/* Vidro apagado. */}
            {lit < 1 ? <div style={abs({ inset: 0, opacity: 1 - lit, background: 'linear-gradient(118deg, #05070A 34%, #141B22 47%, #0A0E13 56%, #05070A)' })} /> : null}
          </div>
        </div>
      </div>
      <Vignette />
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
  const Scene = { letreiro: SignScene, aparelho: PhoneScene, revelacao: RevealScene }[props.variant];
  return (
    <Board background={NIGHT}>
      <div style={{ fontFamily: BODY }}>
        <Scene {...scene} />
      </div>
    </Board>
  );
};
