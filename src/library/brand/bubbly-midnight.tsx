import React from 'react';
import { AbsoluteFill, Img, random, staticFile } from 'remotion';
import { z } from 'zod';
import type { BaseMotionProps } from '../core/style-context';
import { fontFamily } from '../type/fonts';
import { Board, backOut, hump, inOut, lerp, outExpo, seg, useTime } from './bubbly-kinetic';
import { BUBBLY as C } from './colors';

/**
 * "Meia-noite": uma tomada só, sem corte. O mesmo celular fica na tela do escuro ao amanhecer:
 * apagado, aceso com a página de agendamento, aberto em camadas e, virado, com a agenda da dona.
 * Todas as ações caem na grade da música (`beat` + n compassos de `bar`).
 */
const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');

export const bubblyKinMidnightSchema = z.object({
  sleeping: z.string().default('Você já foi dormir.').describe('Frase com o celular apagado'),
  awake: z.string().default('Sua cliente, não.').describe('Frase quando a tela acende'),
  morning: z.string().default('Bom dia.').describe('Primeira frase do amanhecer'),
  result: z.string().default('Sua agenda andou sozinha.').describe('Frase final, embaixo do bom dia'),
  handle: z.string().default('@bubbly.agent').describe('Perfil embaixo do nome bubbly'),
  place: z.string().default('Studio Aurora').describe('Nome do lugar, no topo da tela do celular'),
  service: z.string().default('Corte'),
  name: z.string().default('Ana Souza').describe('Nome da cliente'),
  time: z.string().default('09:00').describe('Horário escolhido'),
  agenda: z.string().default('').describe('Imagem em public/ da agenda da dona (900x1951); vazio = agenda desenhada'),
  beat: z.number().min(1).default(3.28).describe('Segundo em que o ritmo entra e a tela acende'),
  bar: z.number().min(1).max(4).default(2.218).describe('Duração do compasso, em segundos'),
  handoff: z.number().min(0).default(0).describe('Segundo em que o celular dá lugar ao objeto 3D por cima (0 = fica até o fim)'),
});

/** Tela do celular em px e o centro dele na prancheta. A proporção é a da imagem da agenda. */
const [SW, SH, RIM] = [450, 975, 9];
const [CX, CY] = [540, 1070];
const LENS = 1700;
/** Giro em que o objeto 3D aparece parado; o celular chega nele antes da troca. */
const SETTLE_TURN = 22;
const SETTLE_UP = 73;
/** Onde está o horário das 9h na imagem da agenda, em fração da tela. */
const BLOCK = { x: 147 / 900, y: 322 / 1951, w: 710 / 900, h: 178 / 1951 };
const CHIP = { w: 122, h: 74 };
const SLOTS = ['08:00', '08:30', '', '10:15', '11:00', '13:30', '14:15', '16:00', '17:15'];
const slotAt = (i: number) => ({ x: 24 + (i % 3) * 140, y: 236 + Math.floor(i / 3) * 96 });
const SERVICES = ['', 'Escova', 'Manicure', 'Coloração'];

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
const mixRgb = (a: number[], b: number[], p: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], p))).join(',')})`;

/** A frase entra letra por letra subindo da máscara e sai pela mesma máscara: movimento contínuo, sem estalo. */
const Line: React.FC<{ text: string; t: number; from: number; to?: number; top: number; size: number; color: string; weight?: number }> = ({ text, t, from, to = 999, top, size, color, weight = 700 }) => {
  if (t < from || t > to + 0.6) return null;
  const out = inOut(seg(t, to, 0.5));
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, height: size * 1.3, overflow: 'hidden', display: 'flex', justifyContent: 'center', fontFamily: BODY, fontWeight: weight, fontSize: size, lineHeight: 1.25, color, letterSpacing: '-.02em', whiteSpace: 'pre' }}>
      {Array.from(text).map((ch, i) => (
        <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - outExpo(seg(t, from + i * 0.022, 0.6))) * 115 - out * 115}%)` }}>
          {ch}
        </span>
      ))}
    </div>
  );
};

/** Mesma conta do CSS para `rotateY`, para o horário sair da tela em 3D sem pulo. */
const project = (x: number, y: number, z: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  const s = LENS / (LENS - (-x * Math.sin(a) + z * Math.cos(a)));
  return { x: (x * Math.cos(a) + z * Math.sin(a)) * s, y: y * s, s };
};

const layer = (z: number): React.CSSProperties => ({ position: 'absolute', inset: 0, transform: `translateZ(${z}px)`, backfaceVisibility: 'hidden' });

export const BubblyKinMidnight: React.FC<z.infer<typeof bubblyKinMidnightSchema> & BaseMotionProps> = (props) => {
  const { sleeping, awake, morning, result, handle, place, service, name, time, agenda, beat, bar, handoff } = props;
  const t = useTime();
  const at = (n: number) => beat + n * bar;

  const lit = outExpo(seg(t, at(0), 0.5));
  const [tapService, tapTime, tapOk, open, land, dawnAt, sunUp] = [at(0.5), at(1), at(1.5), at(2), at(3), at(3.15), at(4)];
  const dawn = inOut(seg(t, dawnAt, bar * 1.15));
  const times = outExpo(seg(t, tapService + 0.16, 0.45));
  const done = t >= tapOk + 0.06;

  // Abre em camadas, gira 180° e mostra a agenda no verso: um movimento só, do toque ao pouso.
  const apart = inOut(seg(t, open - 0.15, 0.8)) - inOut(seg(t, open + bar * 0.62, 0.55));
  const lean = -34 * inOut(seg(t, open - 0.15, 0.85));
  const flip = inOut(seg(t, open + bar * 0.52, bar * 0.46));
  const sway = Math.sin(t * 0.9) * 5 * (1 - seg(t, open - 0.6, 0.6)) - 16 * (1 - lit);
  // Do pouso até a troca, vira devagar para a pose em que o objeto 3D assume.
  const settle = handoff ? inOut(seg(t, land + 0.3, handoff - land - 0.3)) : 0;
  const turn = sway + lerp(lean, -180, flip) + settle * -SETTLE_TURN;
  const push = 0.94 + 0.05 * seg(t, 0, beat) + 0.11 * lit - 0.1 * inOut(seg(t, open - 0.2, 0.9)) + 0.08 * inOut(seg(t, land - 0.4, 0.8)) - settle * 0.085;
  const bob = Math.sin(t * 1.5) * 7 * (1 - settle);
  const gone = handoff ? seg(t, handoff, 0.1) : 0;

  // O horário escolhido: preso à grade, depois solto na frente de tudo, depois encaixado na agenda.
  const lift = inOut(seg(t, open + 0.25, 0.7));
  const free = t >= open + 0.25;
  const fly = inOut(seg(t, open + bar * 0.5, bar * 0.5));
  const landed = t >= land;
  const s2 = slotAt(2);
  const from = project(s2.x + CHIP.w / 2 - SW / 2, s2.y + CHIP.h / 2 - SH / 2, 3 * 95 * apart + 150 * lift, sway + lean);
  const to = { x: (BLOCK.x + BLOCK.w / 2 - 0.5) * SW, y: (BLOCK.y + BLOCK.h / 2 - 0.5) * SH };
  const chip = {
    x: lerp(from.x, to.x, fly) + 90 * hump(fly),
    y: lerp(from.y, to.y, fly) - 170 * hump(fly),
    w: lerp(CHIP.w, BLOCK.w * SW, inOut(seg(fly, 0.35, 0.65))),
    h: lerp(CHIP.h, BLOCK.h * SH, inOut(seg(fly, 0.35, 0.65))),
    s: lerp(from.s * (1 + 0.35 * lift), 1, fly) + 0.45 * hump(fly),
    ry: (sway + lean) * (1 - lift),
    text: seg(fly, 0.55, 0.3),
  };
  const press = (when: number) => 1 - 0.08 * hump(seg(t, when, 0.22));
  const ring = seg(t, land, 0.7);

  const minutes = 510 * inOut(seg(t, dawnAt, bar * 1.05));
  const ink = mixRgb([255, 255, 255], [23, 20, 43], seg(dawn, 0.42, 0.14));
  const soft = mixRgb([207, 194, 255], [85, 53, 230], seg(dawn, 0.42, 0.14));
  const clockOut = inOut(seg(t, sunUp - 0.15, 0.5));

  const text: React.CSSProperties = { position: 'absolute', fontFamily: BODY, fontWeight: 700, color: C.ink, whiteSpace: 'nowrap' };
  const face: React.CSSProperties = { position: 'absolute', inset: 0, borderRadius: 60, overflow: 'hidden', backfaceVisibility: 'hidden' };
  const shell: React.CSSProperties = { position: 'absolute', inset: -RIM, borderRadius: 69, backfaceVisibility: 'hidden', background: 'linear-gradient(150deg, #4A4468, #17142B 40%, #2B2647)' };

  return (
    <Board background="#0E0828">
      {/* Céu: noite embaixo, amanhecer por cima. Passa das bordas da prancheta de propósito. */}
      <div style={{ position: 'absolute', inset: -400, background: 'radial-gradient(60% 46% at 50% 56%, #2F1C80, #1A0F4C 55%, #0E0828)' }} />
      {Array.from({ length: 46 }, (_, i) => {
        const size = 2 + random(`s${i}`) * 5;
        return <div key={i} style={{ position: 'absolute', left: random(`x${i}`) * 1080, top: random(`y${i}`) * 1500 - dawn * 160, width: size, height: size, borderRadius: 9, background: '#FFFFFF', opacity: (0.25 + 0.45 * Math.abs(Math.sin(t * (0.6 + random(`v${i}`)) + i))) * (1 - dawn) }} />;
      })}
      <div style={{ position: 'absolute', inset: -400, opacity: dawn, background: 'linear-gradient(180deg, #BFAEFF 12%, #DCCFFF 36%, #FFD3E0 62%, #FFE9B0 88%)' }} />
      <div style={{ position: 'absolute', left: CX - 430, top: lerp(1900, 610, dawn), width: 860, height: 860, borderRadius: '50%', opacity: dawn, background: 'radial-gradient(circle, #FFFDF2 0 34%, #FFE58A 46%, rgba(255,200,170,.45) 58%, transparent 70%)' }} />
      {/* Luz que a tela joga no quarto. */}
      <AbsoluteFill style={{ opacity: lit * (1 - dawn) * (0.85 + 0.15 * hump(((t - beat) / (bar / 4)) % 1)), background: `radial-gradient(46% 34% at 50% ${(CY / 1920) * 100}%, rgba(142,115,255,.85), rgba(109,74,255,.28) 55%, transparent 100%)` }} />

      {/* Relógio: conta a noite inteira. */}
      <div style={{ ...text, left: 0, right: 0, top: 236, textAlign: 'center', fontSize: 84, fontWeight: 600, letterSpacing: '.04em', color: soft, opacity: seg(t, 0.1, 0.5) * (1 - clockOut), transform: `translateY(${-clockOut * 60}px)`, fontVariantNumeric: 'tabular-nums' }}>{hhmm(minutes)}</div>
      <Line text={sleeping} t={t} from={0.35} to={beat - 0.3} top={345} size={96} color={ink} />
      <Line text={awake} t={t} from={beat + 0.05} to={open - 0.1} top={345} size={108} color={ink} />
      <Line text={morning} t={t} from={sunUp - 0.05} top={222} size={122} color={C.ink} />
      <Line text={result} t={t} from={at(4.5)} top={376} size={70} color="#5535E6" />

      <div style={{ position: 'absolute', left: CX, top: CY, opacity: 1 - gone, transform: `translate(${-8 * settle}px, ${bob - SETTLE_UP * settle}px) scale(${push})` }}>
        <div style={{ position: 'absolute', left: -SW / 2, top: SH / 2 + 34, width: SW, height: 60, borderRadius: '50%', background: 'rgba(14,8,40,.55)', filter: 'blur(26px)', transform: `scaleX(${lerp(1, 0.55, hump(flip))})` }} />
        <div style={{ position: 'absolute', left: -SW / 2, top: -SH / 2, width: SW, height: SH, perspective: LENS }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${turn}deg)` }}>
            {/* Frente: o celular da cliente. */}
            <div style={{ ...shell, transform: 'translateZ(-1px)' }} />
            <div style={{ ...face, background: `linear-gradient(170deg, #EDE8FF, ${C.bg} 40%)` }} />
            <div style={layer(95 * apart)}>
              <div style={{ position: 'absolute', left: SW / 2 - 52, top: 14, width: 104, height: 28, borderRadius: 20, background: C.ink }} />
              <div style={{ ...text, left: 26, top: 58, fontFamily: BRAND, fontWeight: 900, fontSize: 28, color: C.primary, letterSpacing: '-.04em' }}>bubbly</div>
              <div style={{ ...text, left: 26, top: 94, fontSize: 38 }}>{place}</div>
              <div style={{ ...text, left: 26, top: 150, fontSize: 25, color: C.muted, opacity: 1 - times }}>Escolha o serviço</div>
              <div style={{ ...text, left: 26, top: 150, fontSize: 25, color: C.muted, opacity: times }}>{service} · sexta-feira</div>
            </div>
            <div style={layer(190 * apart)}>
              {times < 1
                ? SERVICES.map((label, i) => {
                    const on = i === 0 && t >= tapService;
                    return (
                      <div key={i} style={{ position: 'absolute', left: 24, right: 24, top: 212 + i * 124, height: 106, borderRadius: 28, boxSizing: 'border-box', padding: '0 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: BODY, fontWeight: 700, fontSize: 32, color: on ? '#FFFFFF' : C.ink, background: on ? C.primary : '#FFFFFF', boxShadow: '0 12px 26px -12px rgba(27,17,64,.3)', opacity: (1 - times) * outExpo(seg(t, at(0) + 0.08 + i * 0.07, 0.35)), transform: `translate(${-times * 90}px, ${(1 - outExpo(seg(t, at(0) + 0.08 + i * 0.07, 0.4))) * 50}px) scale(${i ? 1 : press(tapService)})` }}>
                        {label || service}
                        <span style={{ fontSize: 34, color: on ? '#FFFFFF' : C.lilac }}>{on ? '✓' : '›'}</span>
                      </div>
                    );
                  })
                : null}
              {SLOTS.map((slot, i) => {
                const p = outExpo(seg(t, tapService + 0.2 + i * 0.025, 0.4));
                const on = i === 2 && t >= tapTime;
                if (i === 2 && free) return <div key={i} style={{ position: 'absolute', left: s2.x, top: s2.y, ...{ width: CHIP.w, height: CHIP.h }, boxSizing: 'border-box', borderRadius: 24, border: `3px dashed ${C.lilac}` }} />;
                const { x, y } = slotAt(i);
                return (
                  <div key={i} style={{ position: 'absolute', left: x, top: y, width: CHIP.w, height: CHIP.h, borderRadius: 24, display: 'grid', placeItems: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 30, color: on ? '#FFFFFF' : C.ink, background: on ? C.primary : '#FFFFFF', boxShadow: '0 10px 22px -10px rgba(27,17,64,.3)', opacity: p, transform: `translateX(${(1 - p) * 80}px) scale(${i === 2 ? press(tapTime) : 1})` }}>{slot || time}</div>
                );
              })}
            </div>
            <div style={layer(285 * apart)}>
              <div style={{ position: 'absolute', left: 24, right: 24, bottom: 56, height: 92, borderRadius: 60, display: 'grid', placeItems: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 34, color: '#FFFFFF', background: done ? '#17935A' : C.primary, opacity: outExpo(seg(t, tapTime + 0.1, 0.3)), transform: `translateY(${(1 - outExpo(seg(t, tapTime + 0.1, 0.4))) * 60}px) scale(${press(tapOk)})` }}>{done ? 'Agendado ✓' : `Confirmar ${time}`}</div>
            </div>
            {/* Vidro apagado: escuro com um reflexo, some quando a tela acende. */}
            {lit < 1 ? <div style={{ ...face, opacity: 1 - lit, transform: 'translateZ(1px)', background: 'linear-gradient(118deg, #0B0720 34%, #241A55 47%, #120B33 56%, #0B0720)' }} /> : null}

            {/* Verso: a agenda da dona. */}
            <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: 'rotateY(180deg)' }}>
              <div style={{ ...shell, transform: 'translateZ(1px)' }} />
              <div style={{ ...face, background: C.bg, transform: 'translateZ(2px)' }}>
                {agenda ? <Img src={/^https?:/.test(agenda) ? agenda : staticFile(agenda)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                {/* O lugar fica vago até o horário pousar. */}
                {landed && agenda ? null : (
                  <div style={{ position: 'absolute', left: `${BLOCK.x * 100 - 0.6}%`, top: `${BLOCK.y * 100 - 0.2}%`, width: `${BLOCK.w * 100 + 1.2}%`, height: `${BLOCK.h * 100 + 0.4}%`, borderRadius: 14, background: '#F4F1FD', boxShadow: `inset 0 0 0 2px ${C.lilac}`, opacity: landed ? 0 : 1 }} />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* O horário solto, sempre na frente. Depois do pouso só o brilho fica. */}
        {free && !landed ? (
          <div style={{ position: 'absolute', left: chip.x, top: chip.y, width: chip.w, height: chip.h, marginLeft: -chip.w / 2, marginTop: -chip.h / 2, borderRadius: lerp(24, 16, fly), background: mixRgb([109, 74, 255], [237, 232, 255], chip.text), boxShadow: `0 ${30 * lift}px ${60 * lift}px -14px rgba(14,8,40,.6), 0 0 ${70 * lift * (1 - fly)}px rgba(185,166,255,.8)`, transform: `perspective(${LENS}px) rotateY(${chip.ry}deg) rotate(${-7 * hump(fly)}deg) scale(${chip.s})` }}>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 30, color: '#FFFFFF', opacity: 1 - chip.text }}>{time}</div>
            <div style={{ position: 'absolute', left: 13, top: 8, fontFamily: BODY, color: '#3B22B8', opacity: chip.text, whiteSpace: 'nowrap' }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{name}</div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>
                {time} · {service}
              </div>
            </div>
          </div>
        ) : null}
        {ring > 0 && ring < 1 ? <div style={{ position: 'absolute', left: to.x, top: to.y, width: BLOCK.w * SW, height: BLOCK.h * SH, margin: `${(-BLOCK.h * SH) / 2}px 0 0 ${(-BLOCK.w * SW) / 2}px`, borderRadius: 18, boxSizing: 'border-box', border: `6px solid ${C.primary}`, opacity: 1 - ring, transform: `scale(${1 + 0.35 * outExpo(ring)}, ${1 + 0.9 * outExpo(ring)})` }} /> : null}
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 1424, textAlign: 'center', opacity: seg(t, at(5), 0.3), transform: `scale(${0.8 + 0.2 * backOut(seg(t, at(5), 0.5))})` }}>
        <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 104, lineHeight: 1, letterSpacing: '-.045em', color: C.primary }}>bubbly</div>
        <div style={{ marginTop: 4, fontFamily: BODY, fontWeight: 700, fontSize: 38, color: '#5535E6' }}>{handle}</div>
      </div>
    </Board>
  );
};
