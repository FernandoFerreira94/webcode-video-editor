import React, { useCallback } from 'react';
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { BUBBLY } from '../brand/colors';
import { GlCanvas, type DrawGl } from '../core/gl';
import type { BaseMotionProps } from '../core/style-context';
import { Title } from '../objeto3d/overlay';
import { clamp, pop } from '../objeto3d/timeline';
import { fontFamily } from '../type/fonts';
import { at, BEAT, CUTS, DURATION, SPEECH, stateAt } from './agenda';
import { useFonts } from './Natal3D';
import { drawNatal } from './render';

export const agendaNatalSchema = z.object({
  hook: z.string().default('Agenda de hoje:').describe('Abertura, linha 1'),
  hook2: z.string().default('24 de dezembro').describe('Abertura, linha 2'),
  home: z.string().default('Casa cheia').describe('Compromisso das 19:00 (casa)'),
  sweet: z.string().default('Panetone').describe('Compromisso das 20:00 (panetone)'),
  joke: z.string().default('com uva-passa, sim').describe('Brincadeira, quando as passas pulam'),
  gift: z.string().default('Presente').describe('Compromisso das 21:00 (presente)'),
  hug: z.string().default('Abraço apertado').describe('Compromisso das 22:00 (coração de bengalas)'),
  year: z.string().default('Você cuidou').describe('Árvore crescendo, linha 1'),
  year2: z.string().default('de todo mundo.').describe('Árvore crescendo, linha 2'),
  turn: z.string().default('Agora é a sua vez.').describe('Árvore acesa'),
  wish: z.string().default('Feliz Natal!').describe('Frase final, com todos juntos'),
  sign: z.string().default('Com carinho, da Bubbly').describe('Assinatura, embaixo do globo'),
  credit: z.string().default('Produzido pela WebCode'),
});

type Props = z.infer<typeof agendaNatalSchema> & BaseMotionProps;

const WHITE = '#FFFFFF';
const GOLD = '#FFD98A';
const OUT = 0.16;

/** Etiqueta da agenda: a hora (ou o nome de quem fala) e o visto que entra quando o compromisso se cumpre. */
const Tag: React.FC<{ t: number; from: number; until: number; text: string; done?: number }> = ({ t, from, until, text, done }) => {
  const { width, height } = useVideoConfig();
  if (t < from || t > until + OUT) return null;
  const u = width / 1080;
  const p = pop((t - from) / 0.4);
  const bye = clamp((t - until) / OUT);
  const check = done === undefined ? 0 : pop((t - done) / 0.36);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0.118 * height, display: 'flex', justifyContent: 'center', opacity: 1 - bye }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 * u, height: 84 * u, padding: `0 ${done === undefined ? 40 * u : 18 * u}px 0 ${40 * u}px`, borderRadius: 42 * u, background: 'rgba(255,255,255,.94)', boxShadow: `0 ${14 * u}px ${44 * u}px rgba(20,6,70,.45)`, transform: `scale(${0.6 + 0.4 * p}) translateY(${-30 * u * bye}px)`, fontFamily: fontFamily('nunito'), fontWeight: 900, fontSize: 52 * u, letterSpacing: '-0.01em', color: '#5535E6', textShadow: 'none', fontVariantNumeric: 'tabular-nums' }}>
        {text}
        {done === undefined ? null : (
          <svg width={52 * u} height={52 * u} viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" fill={BUBBLY.soft} />
            <circle cx="26" cy="26" r={24 * check} fill="#22C55E" />
            <path d="M15 27l8 8 15-17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="36" strokeDashoffset={36 * (1 - clamp((t - (done + 0.06)) / 0.16))} opacity={t > done + 0.06 ? 1 : 0} />
          </svg>
        )}
      </div>
    </div>
  );
};

/**
 * Reel de Natal no ritmo de rock dos anos 50: a agenda da noite passa na batida e a turma toda deseja Feliz Natal.
 * Os tempos são fixos (agenda.ts), porque imagem, trilha e falas seguem a mesma grade.
 */
export const AgendaNatal: React.FC<Props> = (props) => {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const ready = useFonts();
  const final = getRemotionEnvironment().isRendering;
  const [w, h] = final ? [width, height] : [Math.round(width * 0.4), Math.round(height * 0.4)];
  const fade = clamp((DURATION - t) / 0.3);
  // Nas viradas de câmera a imagem anda muito por quadro: mais instantes somados, para o borrão sair liso.
  const near = Math.min(...Array.from({ length: 13 }, (_, i) => Math.abs(t - at(i + 1))));
  const samples = final ? (near < 0.26 && t > CUTS[3][0] ? 22 : 10) : 1;
  const draw = useCallback<DrawGl>((scope, cw, ch) => drawNatal(scope, cw, ch, { time: t, fps, samples, fade: 1, stateAt }), [t, fps, samples]);
  const line = (n: number, text: string, from: number, until: number, over: { top?: number; size?: number; color?: string } = {}) => (
    <Title key={`${n}-${text}`} t={t} at={from} until={until} text={text} top={over.top ?? 0.170} size={over.size ?? 124} color={over.color ?? WHITE} pace={1.9} />
  );
  const end = (n: number) => at(n) - 0.2;
  const people = [['Topete', 'Feliz Natal!'], ['Rabo de cavalo', 'Boas festas!'], ['Dino', 'Muita felicidade!'], ['Boné', 'Muita paz!'], ['Barba', 'E muita riqueza!']];

  return (
    <AbsoluteFill style={{ background: '#1A0F45' }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {ready ? <GlCanvas width={w} height={h} draw={draw} style={{ width, height }} /> : null}
      </AbsoluteFill>
      {/* Escurece só o alto, onde fica o texto: na turma, atrás dele passam a árvore e os enfeites. */}
      <AbsoluteFill style={{ opacity: fade * clamp((t - CUTS[3][0]) / 0.5), background: 'linear-gradient(180deg, rgba(28,10,92,.62), rgba(28,10,92,.42) 20%, rgba(28,10,92,0) 32%)' }} />
      <AbsoluteFill style={{ opacity: fade, textShadow: `0 ${height * 0.002}px ${height * 0.018}px rgba(20,6,70,.75)` }}>
        {line(0, props.hook, -0.3, end(1), { top: 0.122, size: 116 })}
        {line(0, props.hook2, at(0, 2) - 0.05, end(1), { top: 0.184, size: 116, color: GOLD })}
        {[[1, '19:00', props.home], [2, '20:00', props.sweet], [3, '21:00', props.gift], [4, '22:00', props.hug]].map(([n, hour, text]) => (
          <React.Fragment key={hour}>
            <Tag t={t} from={at(+n) - 0.02} until={end(+n + 1)} text={String(hour)} done={at(+n, 2)} />
            {line(+n, String(text), at(+n) + 0.02, end(+n + 1))}
          </React.Fragment>
        ))}
        {line(2, props.joke, at(2, 2), end(3), { top: 0.236, size: 66, color: GOLD })}
        {line(5, props.year, at(5) + 0.02, end(6), { top: 0.122, size: 116 })}
        {line(5, props.year2, at(5, 1.6), end(6), { top: 0.184, size: 116 })}
        {line(6, props.turn, at(6) + 0.02, end(7), { top: 0.135, size: 124, color: GOLD })}
        {people.map(([name, text], i) => (
          <React.Fragment key={name}>
            <Tag t={t} from={at(7 + i) - 0.02} until={end(8 + i)} text={name} />
            {line(7 + i, text, at(7 + i) + 0.04, end(8 + i))}
          </React.Fragment>
        ))}
        <Tag t={t} from={SPEECH.bubbly - 0.02} until={end(13)} text="Bubbly" />
        {line(12, 'É o que a Bubbly', SPEECH.bubbly + 0.04, end(13), { size: 100 })}
        {line(12, 'deseja pra você!', SPEECH.bubbly + 0.8, end(13), { top: 0.226, size: 100 })}
        {line(13, props.wish, SPEECH.todos + 0.02, 99, { top: 0.115, size: 164, color: GOLD })}
        {line(14, props.sign, at(14, 1), 99, { top: 0.79, size: 54 })}
        {line(14, props.credit, at(14, 1) + BEAT, 99, { top: 0.84, size: 32, color: 'rgba(255,255,255,.62)' })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
