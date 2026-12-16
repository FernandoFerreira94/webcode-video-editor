import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, enter, exit } from '../core/motion';
import type { BaseMotionProps } from '../core/style-context';
import { draw, fitText } from '../ad/base';
import { fontFamily } from '../type/fonts';
import { Bolha } from './Bolha';
import { Burst } from './bubbles';
import { FILM, glass } from './bubbly';
import { BUBBLY as C } from './colors';

/** Itens que mostram a equipe na Bubbly (plano Empresa). Nomes e valores são sempre fictícios. */

const BRAND = fontFamily('nunito');
const BODY = fontFamily('quicksand');
const LEFT = 70;
const WIDTH = 940;
/** Centro dos cartões na altura da tela: acima da legenda, que fica em 70%. */
const MIDDLE = 0.41;
/** Tons de cada pessoa da equipe, na ordem. Texto branco precisa ler em todos. */
const PEOPLE = [
  ['#7C5CFF', C.primary],
  ['#E0608C', '#C9487A'],
  ['#5B49C9', C.eye],
] as const;
const tone = (i: number) => `linear-gradient(150deg, ${PEOPLE[i % PEOPLE.length].join(', ')})`;
const brl = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;

/** Cartão de vidro que sobe inclinado e fica flutuando de leve: a base de todos os itens daqui. */
const Panel: React.FC<{ height: number; durationInFrames: number; mood?: React.ComponentProps<typeof Bolha>['mood']; children: React.ReactNode }> = ({ height: H, durationInFrames, mood, children }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const peek = enter(frame, fps, 8, 'bouncy');
  return (
    <AbsoluteFill style={{ perspective: 1800, opacity: 1 - out, fontFamily: BODY, color: C.ink }}>
      <div style={{ position: 'absolute', left: LEFT, width: WIDTH, top: height * MIDDLE - H / 2, height: H, transform: `translateY(${(1 - p) * 420 - out * 60}px) rotateX(${(1 - p) * 34 + Math.sin(frame / 34) * 1.6}deg) rotateY(${(1 - p) * -16 + Math.sin(frame / 27) * 2.6}deg)` }}>
        {mood ? (
          <div style={{ position: 'absolute', right: 60, top: -196 + (1 - peek) * 220, transform: `rotate(${Math.sin(frame / 20) * 4}deg)` }}>
            <Bolha size={250} mood={mood} look={[-6, 6]} />
          </div>
        ) : null}
        <div style={{ ...glass, position: 'absolute', inset: 0, boxSizing: 'border-box', borderRadius: 60, padding: '40px 38px' }}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};

const Heading: React.FC<{ children: string; width?: number }> = ({ children, width = 600 }) => (
  <div style={{ height: 90, fontFamily: BRAND, fontWeight: 900, fontSize: fitText(children, width, 66, 0.56), letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{children}</div>
);

const Avatar: React.FC<{ name: string; i: number; size: number }> = ({ name, i, size }) => (
  <span style={{ width: size, height: size, borderRadius: size, background: tone(i), color: '#fff', display: 'grid', placeItems: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: size * 0.52, flexShrink: 0 }}>{name.slice(0, 1)}</span>
);

const Check: React.FC<{ from: number; size: number; color?: string }> = ({ from, size, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 13l5 5L20 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(useCurrentFrame(), from, 9)} />
  </svg>
);

/* ---------------------------------------------------------------- caderno */

export const bubblyNotebookSchema = z.object({
  title: z.string().default('Quem recebe quanto?'),
  rows: z.array(z.object({ name: z.string(), value: z.string() })).min(2).max(4).describe('Contas rabiscadas; use nomes e valores fictícios'),
  stagger: z.number().default(0.5).describe('Segundos entre uma linha e outra; acompanhe a fala'),
});

/** O problema: a conta da equipe no caderno, riscada e refeita, com a Bolha preocupada. */
export const BubblyNotebook: React.FC<z.infer<typeof bubblyNotebookSchema> & BaseMotionProps> = ({ title, rows, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = enter(frame, fps, 0, 'smooth');
  const out = exit(frame, durationInFrames, 8);
  const ROW = 168;
  const H = 250 + rows.length * ROW;
  const at = (i: number) => 10 + i * stagger * fps;
  const doubt = at(rows.length) + 4;
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 90, width: 900, top: height * MIDDLE - H / 2, height: H, transform: `translateY(${(1 - p) * 500 - out * 60}px) rotate(${-3 + (1 - p) * -12 + Math.sin(frame / 30) * 0.8}deg)` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: `repeating-linear-gradient(180deg, transparent 0 81px, #CFC7EA 81px 84px), linear-gradient(90deg, transparent 118px, #F3A9BF 118px 122px, transparent 122px), #FFFDF6`, boxShadow: '0 50px 100px rgba(40,24,110,0.35)' }} />
        {Array.from({ length: Math.floor(H / 92) }, (_, i) => (
          <span key={i} style={{ position: 'absolute', left: -26, top: 42 + i * 92, width: 72, height: 22, borderRadius: 22, background: 'linear-gradient(180deg, #D9D3EC, #8D84AE)' }} />
        ))}
        <div style={{ position: 'absolute', left: 150, right: 40, top: 54, fontFamily: BODY, fontWeight: 700, fontSize: fitText(title, 680, 68, 0.54), color: C.eye, whiteSpace: 'nowrap' }}>{title}</div>
        {rows.map((r, i) => {
          const w = draw(frame, at(i), 10);
          const strike = draw(frame, at(i) + 13, 7);
          return (
            <div key={i} style={{ position: 'absolute', left: 150, right: 56, top: 178 + i * ROW, height: 130, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: BODY, fontWeight: 700, fontSize: 62, color: C.ink, clipPath: `inset(-40px ${(1 - w) * 100}% -40px 0)` }}>
              <span>{r.name}</span>
              <span style={{ position: 'relative', color: C.muted }}>
                {r.value}
                {/* Rabisco por cima do valor: a conta não fechou */}
                <svg viewBox="0 0 200 60" preserveAspectRatio="none" style={{ position: 'absolute', left: -14, right: -14, top: 0, width: 'calc(100% + 28px)', height: '100%', overflow: 'visible' }} fill="none" stroke={C.rose} strokeWidth={7} strokeLinecap="round">
                  <path d="M4 38 C50 12 70 54 104 28 S160 46 196 18" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - strike} opacity={strike ? 1 : 0} />
                </svg>
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', right: 60, top: height * MIDDLE + H / 2 - 190 + (1 - enter(frame, fps, 14, 'bouncy')) * 900 }}>
        <Bolha size={330} mood={frame > doubt ? 'triste' : 'normal'} look={[-9, -6]} />
      </div>
      {[0, 1, 2].map((i) => {
        const q = enter(frame, fps, doubt + i * 4, 'bouncy');
        return <span key={i} style={{ position: 'absolute', right: 640 - i * 112, top: height * MIDDLE + H / 2 - 130 - (i % 2) * 46, fontFamily: BRAND, fontWeight: 900, fontSize: 130, color: C.rose, transform: `scale(${q}) rotate(${(i - 1) * 16}deg)` }}>?</span>;
      })}
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- equipe */

export const bubblyTeamSchema = z.object({
  title: z.string().default('Sua equipe'),
  invite: z.string().default('Convite enviado').describe('Texto do convite que chega antes das agendas'),
  people: z.array(z.object({ name: z.string(), role: z.string() })).length(3).describe('Três profissionais, com nomes fictícios'),
  openAt: z.number().default(2.2).describe('Segundo em que as agendas aparecem; acompanhe a fala'),
});

/** O convite chega por link, cada pessoa entra e as três agendas se enchem lado a lado. */
export const BubblyTeam: React.FC<z.infer<typeof bubblyTeamSchema> & BaseMotionProps> = ({ title, invite, people, openAt, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const open = openAt * fps;
  const link = enter(frame, fps, 8, 'bouncy');
  const gone = interpolate(frame, [open - 8, open], [0, 1], { ...clamp01, easing: ease.inOut });
  const SLOTS = 5;
  return (
    <Panel height={1010} durationInFrames={durationInFrames} mood="feliz">
      <Heading>{title}</Heading>
      <div style={{ display: 'flex', gap: 20, marginTop: 10 }}>
        {people.map((person, i) => {
          const join = enter(frame, fps, 24 + i * 9, 'bouncy');
          return (
            <div key={i} style={{ flex: 1, transform: `scale(${join})`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Avatar name={person.name} i={i} size={116} />
              <span style={{ marginTop: 10, fontWeight: 700, fontSize: fitText(person.name, 250, 46, 0.6), whiteSpace: 'nowrap' }}>{person.name}</span>
              <span style={{ fontWeight: 700, fontSize: fitText(person.role, 260, 34, 0.56), color: C.muted, whiteSpace: 'nowrap' }}>{person.role}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'relative', marginTop: 26, height: 570 }}>
        <div style={{ position: 'absolute', left: 40, right: 40, top: 150, height: 190, borderRadius: 54, background: FILM, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, opacity: (1 - gone) * Math.min(1, link * 2), transform: `scale(${link * (1 - gone * 0.3)})`, boxShadow: '0 30px 70px rgba(109,74,255,0.45)' }}>
          <svg width={84} height={84} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: fitText(invite, 590, 64, 0.56), whiteSpace: 'nowrap' }}>{invite}</span>
        </div>
        {people.map((_, i) => (
          <div key={i} style={{ position: 'absolute', left: i * 291, width: 272, top: 0, bottom: 0, borderRadius: 34, background: 'rgba(237,232,255,0.75)', opacity: enter(frame, fps, open + i * 4, 'snappy') }}>
            {Array.from({ length: SLOTS }, (_, k) => {
              // Cada agenda tem os próprios buracos, para ler como três dias diferentes.
              const busy = (k + i * 2) % 5 !== 3;
              const s = enter(frame, fps, open + 5 + i * 5 + k * 4, 'bouncy');
              return (
                <div key={k} style={{ position: 'absolute', left: 14, right: 14, top: 14 + k * 110, height: 98, boxSizing: 'border-box', borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: busy ? tone(i) : 'transparent', border: busy ? undefined : `4px dashed ${C.lilac}`, color: busy ? '#fff' : '#5535E6', fontFamily: BRAND, fontWeight: 900, fontSize: busy ? 48 : 40, transform: `scale(${s})` }}>
                  {busy ? `${String(9 + k * 2 + (i % 2)).padStart(2, '0')}:00` : 'livre'}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Panel>
  );
};

/* ---------------------------------------------------------------- acessos */

export const bubblyAccessSchema = z.object({
  title: z.string().default('Cada um vê o seu'),
  roles: z
    .array(z.object({ name: z.string(), allow: z.string(), deny: z.string().default('') }))
    .min(2)
    .max(3)
    .describe('Quem é, o que vê e o que fica fechado (vazio = nada fechado)'),
  stagger: z.number().default(1.6).describe('Segundos entre um acesso e outro; acompanhe a fala'),
});

/** Três acessos, um abaixo do outro: o que cada pessoa vê, e o cadeado no que não vê. */
export const BubblyAccess: React.FC<z.infer<typeof bubblyAccessSchema> & BaseMotionProps> = ({ title, roles, stagger, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (i: number) => 9 + i * stagger * fps;
  return (
    <Panel height={176 + roles.length * 272} durationInFrames={durationInFrames} mood="normal">
      <Heading>{title}</Heading>
      {roles.map((r, i) => {
        const p = enter(frame, fps, at(i), 'snappy');
        const lock = enter(frame, fps, at(i) + 14, 'bouncy');
        return (
          // O lugar de quem ainda não foi citado fica marcado, para o cartão não parecer vazio.
          <div key={i} style={{ height: 250, marginTop: i ? 22 : 10, borderRadius: 44, boxShadow: `inset 0 0 0 4px ${C.soft}` }}>
          <div style={{ height: 250, boxSizing: 'border-box', padding: '0 32px', display: 'flex', alignItems: 'center', gap: 30, borderRadius: 44, background: '#fff', border: `3px solid ${C.line}`, boxShadow: '0 18px 36px rgba(40,24,110,0.12)', opacity: Math.min(1, p * 1.6), transform: `translateX(${(1 - p) * 260}px)` }}>
            <Avatar name={r.name} i={i} size={130} />
            <div style={{ whiteSpace: 'nowrap' }}>
              <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 56, lineHeight: 1.1 }}>{r.name}</div>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 14, color: C.ok, fontWeight: 700, fontSize: fitText(r.allow, 560, 44, 0.56) }}>
                <Check from={at(i) + 8} size={42} />
                {r.allow}
              </div>
              {r.deny ? (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 14, color: C.muted, fontWeight: 700, fontSize: fitText(r.deny, 560, 44, 0.56), opacity: Math.min(1, lock) }}>
                  <svg width={42} height={42} viewBox="0 0 24 24" fill="none" stroke={C.rose} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ transform: `scale(${lock})` }}>
                    <rect x="4" y="11" width="16" height="10" rx="3" fill={C.rose} />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  {r.deny}
                </div>
              ) : null}
            </div>
          </div>
          </div>
        );
      })}
    </Panel>
  );
};

/* ---------------------------------------------------------------- divisão */

export const bubblySplitSchema = z.object({
  options: z.array(z.string()).min(2).max(3).describe('Formas de combinar com a equipe, na ordem da fala'),
  stagger: z.number().default(0.7).describe('Segundos entre uma opção e outra; acompanhe a fala'),
  chosen: z.number().int().min(0).max(2).default(0).describe('Opção escolhida (0 = a primeira)'),
  label: z.string().default('Atendimento').describe('Texto ao lado do valor total'),
  total: z.number().default(200).describe('Valor fictício do atendimento, em reais'),
  share: z.number().min(0).max(100).default(40).describe('Parte da profissional, em %'),
  name: z.string().default('Júlia').describe('Nome fictício da profissional'),
  splitAt: z.number().default(3.6).describe('Segundo em que o valor se divide; acompanhe a fala'),
});

/** As formas de combinar aparecem, uma é escolhida e o valor do atendimento se divide em dois. */
export const BubblySplit: React.FC<z.infer<typeof bubblySplitSchema> & BaseMotionProps> = ({ options, stagger, chosen, label, total, share, name, splitAt, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const S = splitAt * fps;
  const pick = enter(frame, fps, S - 14, 'bouncy');
  const cut = interpolate(frame, [S, S + 24], [0, 1], { ...clamp01, easing: ease.inOut });
  const mine = (total * share) / 100;
  const parts = [
    { name, value: mine, w: share, bg: tone(1) },
    { name: 'Salão', value: total - mine, w: 100 - share, bg: tone(0) },
  ];
  return (
    <Panel height={190 + options.length * 142 + 420} durationInFrames={durationInFrames} mood={frame > S ? 'feliz' : 'normal'}>
      <Heading>Você escolhe</Heading>
      {options.map((o, i) => {
        const p = enter(frame, fps, 8 + i * stagger * fps, 'bouncy');
        const on = i === chosen ? Math.min(1, pick) : 0;
        return (
          <div key={i} style={{ position: 'relative', height: 122, marginTop: i ? 20 : 8, borderRadius: 40, overflow: 'hidden', border: `4px solid ${on ? C.primary : C.line}`, boxSizing: 'border-box', background: '#fff', opacity: Math.min(1, p * 2) * (i === chosen ? 1 : 1 - Math.min(1, pick) * 0.45), transform: `scale(${0.7 + p * 0.3 + (i === chosen ? Math.sin(Math.min(1, Math.max(0, pick)) * Math.PI) * 0.05 : 0)})` }}>
            <div style={{ position: 'absolute', inset: 0, background: tone(0), clipPath: `circle(${on * 120}% at 8% 50%)` }} />
            <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center', gap: 26, padding: '0 34px', color: on > 0.5 ? '#fff' : C.ink, fontWeight: 700, fontSize: fitText(o, 680, 56, 0.56), whiteSpace: 'nowrap' }}>
              <span style={{ width: 52, height: 52, boxSizing: 'border-box', borderRadius: 52, border: `5px solid ${on > 0.5 ? '#fff' : C.lilac}`, display: 'grid', placeItems: 'center' }}>{on ? <Check from={S - 8} size={30} /> : null}</span>
              {o}
            </div>
          </div>
        );
      })}
      <div style={{ marginTop: 40, opacity: draw(frame, 14, 12) }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontWeight: 700, fontSize: 46, color: C.muted }}>
          <span>{label}</span>
          <span style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 68, color: C.ink }}>{brl(total)}</span>
        </div>
        <div style={{ display: 'flex', gap: cut * 18, marginTop: 18, height: 210 }}>
          {parts.map((part, i) => (
            // Começa meio a meio e desliza até a divisão certa.
            <div key={i} style={{ flexGrow: 50 + (part.w - 50) * cut, flexBasis: 0, minWidth: 0, borderRadius: i ? `${40 * cut}px 40px 40px ${40 * cut}px` : `40px ${40 * cut}px ${40 * cut}px 40px`, position: 'relative', background: tone(0), color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>
              <span style={{ position: 'absolute', inset: 0, background: part.bg, opacity: cut }} />
              <span style={{ position: 'relative', fontWeight: 700, fontSize: 44, opacity: cut }}>{part.name}</span>
              <span style={{ position: 'relative', fontFamily: BRAND, fontWeight: 900, fontSize: 76, lineHeight: 1.1, opacity: cut }}>{brl(part.value * cut)}</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
};

/* -------------------------------------------------------------- fechamento */

export const bubblyPayoutSchema = z.object({
  title: z.string().default('Fechamento da quinzena'),
  people: z.array(z.object({ name: z.string(), value: z.number() })).min(2).max(3).describe('Quem recebe e quanto, tudo fictício'),
  status: z.string().default('Pago').describe('Selo de cada pessoa'),
  paidAt: z.number().default(3).describe('Segundo em que os selos batem; acompanhe a fala'),
  receiptAt: z.number().default(5.4).describe('Segundo em que o recibo sai; acompanhe a fala'),
});

/** O fechamento é conferido, cada pessoa recebe o selo de pago e o recibo sai por cima. */
export const BubblyPayout: React.FC<z.infer<typeof bubblyPayoutSchema> & BaseMotionProps> = ({ title, people, status, paidAt, receiptAt, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const R = receiptAt * fps;
  const receipt = enter(frame, fps, R, 'bouncy');
  const out = exit(frame, durationInFrames, 8);
  const first = people[0];
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - Math.min(1, Math.max(0, receipt)) * 0.45 }}>
        <Panel height={170 + people.length * 212} durationInFrames={durationInFrames} mood={frame > paidAt * fps ? 'feliz' : 'normal'}>
          <Heading width={600}>{title}</Heading>
          {people.map((person, i) => {
            const p = enter(frame, fps, 10 + i * 8, 'snappy');
            const hit = paidAt * fps + i * 7;
            // O selo cai grande e bate, como carimbo.
            const stamp = interpolate(frame, [hit, hit + 6], [0, 1], { ...clamp01, easing: ease.out });
            return (
              <div key={i} style={{ height: 190, marginTop: i ? 22 : 8, boxSizing: 'border-box', padding: '0 30px', display: 'flex', alignItems: 'center', gap: 28, borderRadius: 42, background: '#fff', border: `3px solid ${stamp === 1 ? C.ok : C.line}`, opacity: Math.min(1, p * 1.6), transform: `translateX(${(1 - p) * 260}px)` }}>
                <Avatar name={person.name} i={i} size={112} />
                <div style={{ flex: 1, whiteSpace: 'nowrap' }}>
                  <div style={{ fontWeight: 700, fontSize: 48 }}>{person.name}</div>
                  <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 58, lineHeight: 1.1, color: '#5535E6' }}>{brl(person.value * draw(frame, 14 + i * 8, 24))}</div>
                </div>
                <div style={{ padding: '16px 30px 16px 24px', display: 'flex', alignItems: 'center', gap: 12, borderRadius: 99, background: C.okBg, color: C.ok, fontWeight: 700, fontSize: 48, opacity: stamp, transform: `rotate(-5deg) scale(${2 - stamp})` }}>
                  <Check from={hit + 3} size={46} />
                  {status}
                </div>
              </div>
            );
          })}
        </Panel>
      </div>
      <div style={{ position: 'absolute', left: 190, width: 700, top: height * MIDDLE - 330 + (1 - receipt) * 1900, height: 660, opacity: 1 - out, transform: `rotate(${4 - (1 - receipt) * 14 + Math.sin(frame / 26)}deg)`, fontFamily: BODY, color: C.ink, filter: 'drop-shadow(0 50px 70px rgba(40,24,110,0.45))' }}>
        {/* Serrilha embaixo, como papel destacado */}
        <div style={{ position: 'absolute', inset: 0, background: '#fff', borderRadius: '44px 44px 0 0', clipPath: `polygon(0 0, 100% 0, ${Array.from({ length: 15 }, (_, i) => `${100 - (i * 100) / 14}% ${i % 2 ? 100 : 95.5}%`).join(', ')})` }} />
        <div style={{ position: 'relative', padding: '50px 56px' }}>
          <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 80, letterSpacing: '-0.03em', color: C.primary }}>Recibo</div>
          <div style={{ margin: '20px 0 26px', borderTop: `5px dashed ${C.lilac}` }} />
          <div style={{ fontWeight: 700, fontSize: 46, color: C.muted }}>Profissional</div>
          <div style={{ fontWeight: 700, fontSize: 58 }}>{first.name}</div>
          <div style={{ marginTop: 20, fontWeight: 700, fontSize: 46, color: C.muted }}>Valor pago</div>
          <div style={{ fontFamily: BRAND, fontWeight: 900, fontSize: 92, lineHeight: 1.1 }}>{brl(first.value)}</div>
        </div>
        <div style={{ position: 'absolute', right: 70, top: 92 }}>
          <Burst p={(frame - R - 5) / 24} radius={90} drops={22} seed="recibo" />
          <span style={{ position: 'absolute', left: -60, top: -50, width: 116, height: 116, borderRadius: 116, background: C.okBg, display: 'grid', placeItems: 'center', transform: `scale(${enter(frame, fps, R + 8, 'bouncy')})` }}>
            <Check from={R + 12} size={70} color={C.ok} />
          </span>
        </div>
      </div>
    </>
  );
};

/* ---------------------------------------------------------- mapa de horários */

export const bubblyHeatmapSchema = z.object({
  title: z.string().default('Horários da semana'),
  free: z.string().default('Sobrando').describe('Texto que aponta os horários vazios'),
  freeAt: z.number().default(1.6).describe('Segundo em que os horários vazios acendem; acompanhe a fala'),
});

/** A semana em quadradinhos: quanto mais cheio, mais roxo. No fim, os vazios acendem em rosa. */
export const BubblyHeatmap: React.FC<z.infer<typeof bubblyHeatmapSchema> & BaseMotionProps> = ({ title, free, freeAt, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = freeAt * fps;
  const days = ['Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const hours = ['9h', '11h', '13h', '15h', '17h'];
  const CELL = 146;
  const ROW = 118;
  return (
    <Panel height={960} durationInFrames={durationInFrames} mood={frame > F ? 'surpresa' : 'normal'}>
      <Heading>{title}</Heading>
      <div style={{ position: 'relative', height: 66 + hours.length * ROW, marginTop: 8 }}>
        {days.map((d, x) => (
          <span key={d} style={{ position: 'absolute', left: 118 + x * CELL, width: CELL, textAlign: 'center', fontWeight: 700, fontSize: 44, color: C.muted }}>{d}</span>
        ))}
        {hours.map((h, y) => (
          <React.Fragment key={h}>
            <span style={{ position: 'absolute', left: 4, top: 66 + y * ROW + 26, fontWeight: 700, fontSize: 44, color: C.muted }}>{h}</span>
            {days.map((d, x) => {
              // Vazios fixos no começo da semana, à tarde: formam uma mancha que se lê de longe.
              const empty = x < 2 && y >= 2 && y < 4;
              const load = empty ? 0.1 : 0.5 + random(`mapa-${x}-${y}`) * 0.5;
              const p = enter(frame, fps, 8 + (x + y) * 2, 'bouncy');
              return (
                <span key={d} style={{ position: 'absolute', left: 118 + x * CELL + 7, top: 66 + y * ROW + 6, width: CELL - 14, height: ROW - 12, borderRadius: 28, background: C.primary, opacity: load, transform: `scale(${p})` }} />
              );
            })}
          </React.Fragment>
        ))}
        {hours.flatMap((_, y) =>
          days.map((_d, x) => {
            if (!(x < 2 && y >= 2 && y < 4)) return null;
            const lit = enter(frame, fps, F + (x + y - 2) * 3, 'bouncy');
            return <span key={`${x}-${y}`} style={{ position: 'absolute', left: 118 + x * CELL + 7, top: 66 + y * ROW + 6, width: CELL - 14, height: ROW - 12, boxSizing: 'border-box', borderRadius: 28, background: '#FFD9E4', border: `6px solid ${C.rose}`, transform: `scale(${lit * (1 + Math.sin(frame / 6) * 0.025)})` }} />;
          }),
        )}
      </div>
      <div style={{ position: 'absolute', left: 38, right: 38, bottom: 36, height: 124, borderRadius: 44, background: `linear-gradient(100deg, ${C.primary}, #C9487A)`, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: BRAND, fontWeight: 900, fontSize: fitText(free, 780, 60, 0.56), transform: `scale(${enter(frame, fps, F + 8, 'bouncy')})` }}>{free}</div>
    </Panel>
  );
};
