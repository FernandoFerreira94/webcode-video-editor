import React from 'react';
import { Img, staticFile } from 'remotion';
import { fontFamily } from '../type/fonts';
import { backOut, inOut, outExpo, seg } from './bubbly-kinetic';

/**
 * Celular do estilo suspense. As conversas e a agenda são fotos do Bubbly de verdade, uma por momento
 * (`Projetos/bubbly/ritmo-suspense/captura`); só a tela de bloqueio, com os avisos, e as barras do aparelho são desenhadas. Medidas em pontos de iPhone (393 x 852).
 */
const UI = fontFamily('inter');
const SCREENS = 'telas/bubbly/noite';
export const [PW, PH] = [393, 852];
/** O desenho nasce neste tamanho e a câmera só reduz: assim o texto nunca fica borrado no zoom. */
const NATIVE = 2.3;
const FRAME = 9;

/** Onde cada balão está na foto da conversa: [topo, base], em pontos. */
const REMINDER = [298, 526] as const;
const REPLY = [527, 562] as const;
const BADGE = [562, 587] as const;
const ANSWER = [587, 664] as const;
/** O mesmo, na conversa em que a cliente manda o comprovante. */
const PROOF = [546, 585] as const;
const RECEIVED = [586, 682] as const;

export type PhoneTimes = { wake: number; alerts: number[]; unlock: number; reminder: number; reply: number; pix: number; proof: number; received: number; agenda: number };
export type Alert = { title: string; body: string };
export type PhoneData = { clock: string; date: string; alerts: Alert[] };
/** Ponto da tela do celular (em pontos) que a câmera põe em (540, cy), com escala `s`. */
export type Shot = { s: number; fx: number; fy: number; cy: number };

const abs = (style: React.CSSProperties): React.CSSProperties => ({ position: 'absolute', ...style });

const StatusBar: React.FC<{ clock: string; color: string; time?: boolean }> = ({ clock, color, time = true }) => (
  <div style={abs({ left: 0, right: 0, top: 0, height: 59, color, fontFamily: UI, fontWeight: 700, fontSize: 17 })}>
    {time ? <span style={abs({ left: 51, top: 19, letterSpacing: '-.02em' })}>{clock}</span> : null}
    <svg width={78} height={14} viewBox="0 0 78 14" style={abs({ right: 32, top: 23 })} fill={color}>
      {[4, 6.5, 9.2, 12].map((h, i) => <rect key={i} x={i * 5} y={13 - h} width={3.4} height={h} rx={1} />)}
      <path d="M33 3.1a11 11 0 0 1 7.6 3l1.4-1.5a13 13 0 0 0-18 0l1.4 1.5a11 11 0 0 1 7.6-3Zm0 4a7 7 0 0 1 4.8 1.9l1.4-1.5a9 9 0 0 0-12.4 0L28.200 9A7 7 0 0 1 33 7.100Zm0 6 2.700-2.700a3.800 3.800 0 0 0-5.400 0Z" />
      <rect x={49.500} y={.800} width={24} height={12} rx={3.800} fill="none" stroke={color} strokeOpacity={.45} />
      <rect x={51.300} y={2.600} width={18} height={8.400} rx={2.200} />
      <path d="M75 5v4c.9-.3 1.500-1.100 1.500-2S75.900 5.300 75 5Z" opacity={.5} />
    </svg>
  </div>
);

const HomeBar: React.FC<{ color: string }> = ({ color }) => <div style={abs({ left: 127, bottom: 8, width: 139, height: 5, borderRadius: 3, background: color })} />;

/** Avisos do Bubbly na tela bloqueada: o mais novo entra em cima e empurra os outros, como no iPhone. */
const Alerts: React.FC<{ alerts: Alert[]; at: number[]; t: number }> = ({ alerts, at, t }) => {
  // Texto que passa de uma linha pede o cartão mais alto.
  const height = (a: Alert) => (a.body.length > 42 ? 86 : 67);
  return (
    <>
      {alerts.map((a, i) => {
        const p = seg(t, at[i], 0.45);
        if (p <= 0) return null;
        const y = alerts.slice(i + 1).reduce((sum, b, j) => sum + (height(b) + 8) * outExpo(seg(t, at[i + 1 + j], 0.45)), 262);
        return (
          <div key={i} style={abs({ left: 9, right: 9, top: y, height: height(a), boxSizing: 'border-box', padding: '12px 14px 0 62px', borderRadius: 24, background: 'rgba(44,45,64,.88)', boxShadow: '0 8px 26px rgba(0,0,0,.3), inset 0 0 0 .7px rgba(255,255,255,.18)', opacity: Math.min(1, p * 4), transform: `translateY(${(1 - backOut(p)) * -46}px) scale(${0.86 + 0.14 * backOut(p)})` })}>
            <Img src={staticFile(`${SCREENS}/icone.png`)} style={abs({ left: 13, top: (height(a) - 39) / 2, width: 39, height: 39, borderRadius: 9.5 })} />
            <span style={abs({ right: 15, top: 13, fontWeight: 500, fontSize: 12.5, opacity: 0.6 })}>agora</span>
            <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.28, letterSpacing: '-.015em', paddingRight: 40 }}>{a.title}</div>
            <div style={{ fontWeight: 500, fontSize: 14, lineHeight: 1.32, letterSpacing: '-.012em', marginTop: 2 }}>{a.body}</div>
          </div>
        );
      })}
    </>
  );
};

const LockScreen: React.FC<{ d: PhoneData; t: number; at: PhoneTimes }> = ({ d, t, at }) => (
  <div style={abs({ inset: 0, overflow: 'hidden', color: '#fff', fontFamily: UI, background: '#0A0B18' })}>
    {/* Papel de parede: ondas de luz desfocadas, sem imagem de terceiros. */}
    <div style={abs({ left: -120, top: 330, width: 560, height: 420, borderRadius: '50%', background: '#4B35C9', filter: 'blur(70px)', opacity: 0.75 })} />
    <div style={abs({ left: 130, top: 470 + Math.sin(t) * 8, width: 420, height: 380, borderRadius: '50%', background: '#D85C9A', filter: 'blur(80px)', opacity: 0.55 })} />
    <div style={abs({ left: -60, top: 640, width: 360, height: 300, borderRadius: '50%', background: '#2BA6C9', filter: 'blur(80px)', opacity: 0.5 })} />
    <StatusBar clock={d.clock} color="#fff" time={false} />
    <svg width={18} height={23} viewBox="0 0 18 23" style={abs({ left: 187, top: 68 })} fill="#fff">
      <path d="M4 9V6.500a5 5 0 0 1 10 0V9h-2.200V6.500a2.800 2.800 0 0 0-5.600 0V9Z" />
      <rect x={1.500} y={9} width={15} height={12} rx={3} />
    </svg>
    <div style={abs({ left: 0, right: 0, top: 102, textAlign: 'center', fontWeight: 700, fontSize: 20, opacity: 0.92, letterSpacing: '-.01em' })}>{d.date}</div>
    <div style={abs({ left: 0, right: 0, top: 118, textAlign: 'center', fontWeight: 700, fontSize: 98, letterSpacing: '-.045em', lineHeight: 1.15, opacity: 0.94 })}>{d.clock}</div>
    <Alerts alerts={d.alerts} at={at.alerts} t={t} />
    {[46, 297].map((x, i) => (
      <div key={x} style={abs({ left: x, bottom: 50, width: 50, height: 50, borderRadius: 25, background: 'rgba(255,255,255,.17)', display: 'grid', placeItems: 'center' })}>
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.900} strokeLinejoin="round">
          {i ? <path d="M3 8.500h3.600L8.300 6h7.400l1.700 2.500H21V19H3ZM12 16.800a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z" /> : <path d="M8 3h8v3.500l-2 3V21h-4V9.500l-2-3ZM8 6.500h8M12 12.500v2" />}
        </svg>
      </div>
    ))}
    <HomeBar color="#fff" />
  </div>
);

/** Um trecho da foto que chega com o peso de um balão de conversa. */
const Reveal: React.FC<{ src: string; band: readonly [number, number]; p: number; from: string }> = ({ src, band, p, from }) =>
  p <= 0 ? null : (
    <div style={abs({ left: 0, top: band[0], width: PW, height: band[1] - band[0], overflow: 'hidden', opacity: Math.min(1, p * 3), transformOrigin: from, transform: `scale(${0.8 + 0.2 * backOut(p)})` })}>
      <Img src={staticFile(`${SCREENS}/${src}.jpg`)} style={abs({ left: 0, top: -band[0], width: PW, height: PH })} />
    </div>
  );

const Chat: React.FC<{ t: number; at: PhoneTimes; clock: string }> = ({ t, at, clock }) => (
  <>
    <Img src={staticFile(`${SCREENS}/ana-0.jpg`)} style={abs({ inset: 0, width: PW, height: PH })} />
    <Reveal src="ana-1" band={REMINDER} p={seg(t, at.reminder, 0.35)} from="96% 100%" />
    <Reveal src="ana-2" band={REPLY} p={seg(t, at.reply, 0.35)} from="4% 100%" />
    <Reveal src="ana-2" band={BADGE} p={seg(t, at.reply + 0.45, 0.3)} from="4% 0%" />
    <Reveal src="ana-3" band={ANSWER} p={seg(t, at.reply + 0.85, 0.35)} from="96% 100%" />
    <StatusBar clock={t < at.reply ? clock : later(clock, 1)} color="#fff" />
    <HomeBar color="#17142B" />
  </>
);

const later = (clock: string, minutes: number) => clock.replace(/\d$/, (m) => String((Number(m) + minutes) % 10));

/** A conversa do Pix: a cliente manda a foto do comprovante e o Bubbly responde que recebeu o sinal. */
const PixChat: React.FC<{ t: number; at: PhoneTimes; clock: string }> = ({ t, at, clock }) => (
  <>
    <Img src={staticFile(`${SCREENS}/bia-1.jpg`)} style={abs({ inset: 0, width: PW, height: PH })} />
    <Reveal src="bia-2" band={PROOF} p={seg(t, at.proof, 0.35)} from="4% 100%" />
    <Reveal src="bia-3" band={RECEIVED} p={seg(t, at.received, 0.35)} from="96% 100%" />
    <StatusBar clock={later(clock, 2)} color="#fff" />
    <HomeBar color="#17142B" />
  </>
);

/** A agenda com o card da cliente já marcado como "Sinal pago". */
const Agenda: React.FC<{ clock: string }> = ({ clock }) => (
  <>
    <Img src={staticFile(`${SCREENS}/sinal.jpg`)} style={abs({ inset: 0, width: PW, height: PH })} />
    <StatusBar clock={later(clock, 2)} color="#fff" />
    <HomeBar color="#17142B" />
  </>
);

export const NoirPhone: React.FC<{ t: number; at: PhoneTimes; data: PhoneData; shot: Shot; turn: number; tilt: number; lit: number }> = ({ t, at, data, shot, turn, tilt, lit }) => {
  const open = inOut(seg(t, at.unlock, 0.45));
  const pix = outExpo(seg(t, at.pix, 0.5));
  const agenda = outExpo(seg(t, at.agenda, 0.5));
  const k = shot.s / NATIVE;
  return (
    <div style={abs({ left: 540, top: shot.cy, width: 0, height: 0, perspective: 2600 })}>
      <div style={{ transformStyle: 'preserve-3d', transform: `scale(${k}) rotateY(${turn}deg) rotateX(${tilt}deg)` }}>
        <div style={abs({ left: -shot.fx * NATIVE, top: -shot.fy * NATIVE, width: PW * NATIVE, height: PH * NATIVE })}>
          <div style={{ zoom: NATIVE, position: 'relative', width: PW, height: PH }}>
            {/* Botões, moldura de titânio e a borda preta do vidro. */}
            {[[-FRAME - 2, 150, 30], [-FRAME - 2, 208, 58], [-FRAME - 2, 280, 58], [PW + FRAME - 1.500, 230, 92]].map(([x, y, h]) => (
              <div key={y} style={abs({ left: x, top: y, width: 3.500, height: h, borderRadius: 2, background: 'linear-gradient(180deg, #6D7078, #35373D 12%, #35373D 88%, #17181B)' })} />
            ))}
            <div style={abs({ inset: -FRAME, borderRadius: 64, background: 'linear-gradient(125deg, #9A9DA6, #4A4C54 9%, #2B2D33 30%, #1E1F24 62%, #55585F 90%, #8D9099)' })} />
            <div style={abs({ inset: -FRAME + 2.600, borderRadius: 62, background: '#000', boxShadow: 'inset 0 0 1.500px 1px rgba(255,255,255,.12)' })} />
            <div style={abs({ inset: 0, borderRadius: 55, overflow: 'hidden', background: '#000' })}>
              <div style={abs({ inset: 0, opacity: Math.min(1, lit * 1.4) })}>
                {t >= at.unlock ? <Chat t={t} at={at} clock={data.clock} /> : null}
                {open < 1 ? <div style={abs({ inset: 0, transform: `translateY(${-open * PH}px)` })}><LockScreen d={data} t={t} at={at} /></div> : null}
                {pix > 0 ? <div style={abs({ inset: 0, transform: `translateX(${(1 - pix) * 100}%)` })}><PixChat t={t} at={at} clock={data.clock} /></div> : null}
                {agenda > 0 ? <div style={abs({ inset: 0, transform: `translateX(${(1 - agenda) * 100}%)` })}><Agenda clock={data.clock} /></div> : null}
              </div>
              <div style={abs({ left: PW / 2 - 63, top: 11, width: 126, height: 37, borderRadius: 19, background: '#000' })} />
              {/* Reflexo do vidro: forte apagado, quase nada com a tela acesa. */}
              <div style={abs({ inset: 0, opacity: 1 - 0.82 * lit, background: `linear-gradient(${112 + turn * 0.6}deg, rgba(190,215,235,.16), rgba(190,215,235,.03) 26%, transparent 38%, transparent 60%, rgba(190,215,235,.07) 74%, transparent 82%)` })} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

