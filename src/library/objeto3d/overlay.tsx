import React from 'react';
import { useVideoConfig } from 'remotion';
import { BUBBLY } from '../brand/colors';
import { fontFamily } from '../type/fonts';
import { STOPS, stopTime } from './timeline';

const display = fontFamily('nunito');
const body = fontFamily('quicksand');
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (x: number) => 1 - (1 - clamp(x)) ** 4;
const inn = (x: number) => clamp(x) ** 3;

/** Título curto: cada letra sobe desfocada e firma; na saída, todas vão juntas para cima. */
export const Title: React.FC<{ t: number; at: number; until: number; text: string; top?: number; size?: number; color?: string }> = ({ t, at, until, text, top = 0.125, size = 96, color = BUBBLY.ink }) => {
  const { width, height } = useVideoConfig();
  if (!text || t < at || t > until + 0.25) return null;
  const u = width / 1080;
  const px = Math.min(size, (980 / text.length) * 1.78) * u;
  const bye = inn((t - until) / 0.25);
  let n = 0;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: top * height, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: display, fontWeight: 900, fontSize: px, lineHeight: 1.1, letterSpacing: '-0.025em', color, opacity: 1 - bye, transform: `translateY(${-50 * u * bye}px)`, filter: bye ? `blur(${10 * u * bye}px)` : undefined }}>
      {text.split(' ').map((word, w) => (
        <span key={w} style={{ display: 'inline-block', marginLeft: w ? '0.24em' : 0 }}>
          {[...word].map((ch, i) => {
            const p = out((t - at - n++ * 0.028) / 0.42);
            return (
              <span key={i} style={{ display: 'inline-block', opacity: clamp(p * 1.4), transform: `translateY(${(1 - p) * 0.55}em)`, filter: p < 0.98 ? `blur(${(1 - p) * 14 * u}px)` : undefined }}>
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

/** Atendimentos do dia, um por marco da rua. Nomes fictícios, os mesmos das telas. */
const VISITS = [
  { hour: 9, time: '09:00', name: 'Ana Souza', service: 'Manicure' },
  { hour: 10.5, time: '10:30', name: 'Rafael Dias', service: 'Corte' },
  { hour: 13, time: '13:00', name: 'Marina Lopes', service: 'Escova' },
  { hour: 15.5, time: '15:30', name: 'Camila Rocha', service: 'Esmaltação em gel' },
  { hour: 18, time: '18:00', name: 'Bia Lima', service: 'Hidratação' },
];
const PANEL = { in: 20.35, out: 25.2 };

/** Painel de vidro: o relógio corre junto com a Bolha e cada marco conclui um atendimento. */
export const DayPanel: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (t < PANEL.in || t > PANEL.out + 0.4) return null;
  const u = width / 1080;
  const p = out((t - PANEL.in) / 0.5);
  const bye = inn((t - PANEL.out) / 0.4);
  const times = STOPS.map((_, i) => stopTime(i));
  const done = times.filter((s) => t >= s).length;
  const next = Math.min(done, VISITS.length - 1);
  // Antes do primeiro marco, o relógio sai das 8h.
  const [ta, tb] = [done ? times[done - 1] : PANEL.in, times[next]];
  const [ha, hb] = [done ? VISITS[done - 1].hour : 8, VISITS[next].hour];
  const hour = tb > ta ? ha + (hb - ha) * clamp((t - ta) / (tb - ta)) : hb;
  const minutes = Math.min(18 * 60, Math.floor((hour * 60) / 5) * 5);
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const all = done === VISITS.length;
  const since = done ? t - times[done - 1] : 9;
  const shown = VISITS[all ? next : since < 0.45 && done ? done - 1 : next];
  const finished = all || (since < 0.45 && done > 0);
  return (
    <div
      style={{
        position: 'absolute', left: 60 * u, right: 60 * u, top: 0.1 * height, padding: `${34 * u}px ${44 * u}px ${36 * u}px`, borderRadius: 56 * u,
        background: 'linear-gradient(160deg, rgba(255,255,255,.86), rgba(255,255,255,.66))', backdropFilter: `blur(${26 * u}px) saturate(1.4)`,
        boxShadow: `0 ${26 * u}px ${70 * u}px rgba(43,26,120,.20), inset 0 ${2 * u}px 0 rgba(255,255,255,.95), inset 0 0 0 ${1.5 * u}px rgba(255,255,255,.6)`,
        fontFamily: body, fontWeight: 700, color: BUBBLY.ink, opacity: Math.min(p * 1.3, 1 - bye), transform: `translateY(${(1 - p) * -90 * u - bye * 70 * u}px) scale(${0.94 + 0.06 * p})`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ fontFamily: display, fontWeight: 900, fontSize: 138 * u, lineHeight: 0.95, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{clock}</div>
        <div style={{ fontSize: 40 * u, color: BUBBLY.primary, paddingBottom: 12 * u }}>{all ? 'Dia concluído' : `${done} de ${VISITS.length} atendimentos`}</div>
      </div>
      <div style={{ display: 'flex', gap: 12 * u, margin: `${26 * u}px 0 ${28 * u}px` }}>
        {VISITS.map((v, i) => {
          const fill = i < done ? 1 : i === done ? clamp((t - ta) / (tb - ta)) : 0;
          return (
            <div key={v.time} style={{ flex: 1, height: 14 * u, borderRadius: 9 * u, background: '#DDD6F7', overflow: 'hidden' }}>
              <div style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 9 * u, background: BUBBLY.primary }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 26 * u }}>
        <div style={{ width: 92 * u, height: 92 * u, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 38 * u, color: '#fff', background: finished ? BUBBLY.ok : BUBBLY.primary, transform: `scale(${1 + 0.16 * Math.sin(Math.PI * clamp(since / 0.3))})` }}>
          {finished ? <Check size={50 * u} /> : shown.name.split(' ').map((s) => s[0]).join('')}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 48 * u, lineHeight: 1.15 }}>{shown.name}</div>
          <div style={{ fontSize: 36 * u, color: BUBBLY.muted }}>{shown.service}</div>
        </div>
        <div style={{ fontSize: 42 * u, color: finished ? BUBBLY.ok : BUBBLY.ink }}>{finished ? 'Concluído' : shown.time}</div>
      </div>
    </div>
  );
};

const Check: React.FC<{ size: number; color?: string; draw?: number }> = ({ size, color = '#fff', draw = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5 10 17.5 19.5 7" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
  </svg>
);

/** O que acontece quando o sinal cai: um item por batida, embaixo da moeda. */
export const CoinList: React.FC<{ t: number; items: string[] }> = ({ t, items }) => {
  const { width, height } = useVideoConfig();
  if (t < 30 || t > 31.9) return null;
  const u = width / 1080;
  return (
    <div style={{ position: 'absolute', left: 150 * u, right: 150 * u, top: 0.6 * height, display: 'grid', gap: 24 * u, fontFamily: body, fontWeight: 700, fontSize: 50 * u, color: BUBBLY.ink }}>
      {items.slice(0, 3).map((item, i) => {
        const p = out((t - 30 - i * 0.5) / 0.4);
        const bye = inn((t - 31.4 - i * 0.05) / 0.25);
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 28 * u, padding: `${22 * u}px ${32 * u}px`, borderRadius: 40 * u, background: '#fff', boxShadow: `0 ${16 * u}px ${44 * u}px rgba(43,26,120,.13)`, opacity: Math.min(clamp(p * 1.4), 1 - bye), transform: `translateY(${(1 - p) * 70 * u + bye * 60 * u}px) scale(${0.92 + 0.08 * p})`, filter: p < 0.98 ? `blur(${(1 - p) * 12 * u}px)` : undefined }}>
            <span style={{ width: 66 * u, height: 66 * u, borderRadius: '50%', background: BUBBLY.ok, display: 'grid', placeItems: 'center' }}>
              <Check size={40 * u} draw={clamp((t - 30.12 - i * 0.5) / 0.22)} />
            </span>
            {item}
          </div>
        );
      })}
    </div>
  );
};

/** Assinatura: frase em cima do nome, chamada e crédito embaixo. */
export const ClosingLines: React.FC<{ t: number; closing: string; action: string; bio: string; credit: string }> = ({ t, closing, action, bio, credit }) => {
  const { width, height } = useVideoConfig();
  const u = width / 1080;
  const p = out((t - 37.5) / 0.45);
  const tap = 1 - 0.05 * Math.sin(Math.PI * clamp((t - 38.5) / 0.3)) - 0.05 * Math.sin(Math.PI * clamp((t - 39.5) / 0.3));
  return (
    <>
      <Title t={t} at={37} until={99} text={closing} top={0.33} size={76} />
      {t >= 37.5 ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0.625 * height, display: 'grid', justifyItems: 'center', fontFamily: body, fontWeight: 700 }}>
          <div style={{ padding: `${30 * u}px ${64 * u}px`, borderRadius: 99 * u, color: '#fff', fontFamily: display, fontWeight: 900, fontSize: 64 * u, background: BUBBLY.primary, boxShadow: `0 ${22 * u}px ${54 * u}px rgba(109,74,255,.36), inset 0 ${3 * u}px 0 rgba(255,255,255,.28)`, opacity: clamp(p * 1.4), transform: `translateY(${(1 - p) * 60 * u}px) scale(${(0.86 + 0.14 * p) * tap})` }}>
            {action}
          </div>
        </div>
      ) : null}
      <Title t={t} at={38} until={99} text={bio} top={0.715} size={48} color={BUBBLY.muted} />
      <Title t={t} at={38.5} until={99} text={credit} top={0.8} size={38} color={BUBBLY.muted} />
    </>
  );
};
