import React, { useCallback, useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { GlCanvas, type DrawGl } from '../core/gl';
import type { BaseMotionProps } from '../core/style-context';
import { Title } from '../objeto3d/overlay';
import { fontsReady } from '../type/fonts';
import { drawNatal } from './render';
import { DURATION, stateAt } from './timeline';

export const natal3dSchema = z.object({
  hook: z.string().default('Hoje não tem').describe('Primeira linha, enquanto a luzinha cai (0,3 s)'),
  hook2: z.string().default('horário marcado.').describe('Segunda linha da abertura (1,2 s)'),
  home: z.string().default('Tem casa cheia.').describe('Casa com as janelas acesas (5 s)'),
  sweet: z.string().default('Tem panetone.').describe('Panetone (9,1 s)'),
  joke: z.string().default('Com uva-passa, sim.').describe('Brincadeira, quando as passas pulam (10,6 s)'),
  gift: z.string().default('Tem presente.').describe('Caixa de presente (12,9 s)'),
  hug: z.string().default('Tem abraço apertado.').describe('As duas bengalas viram um coração (15,1 s)'),
  year: z.string().default('Você cuidou').describe('Árvore crescendo, linha 1 (18,1 s)'),
  year2: z.string().default('de todo mundo.').describe('Árvore crescendo, linha 2 (18,75 s)'),
  turn: z.string().default('Agora é a sua vez.').describe('Árvore acesa (20,6 s)'),
  wish: z.string().default('Feliz Natal!').describe('Frase final, em cima do globo (23,75 s)'),
  sign: z.string().default('Com carinho, da Bubbly').describe('Assinatura, embaixo do globo (25 s)'),
  credit: z.string().default('Produzido pela WebCode'),
});

type Props = z.infer<typeof natal3dSchema> & BaseMotionProps;

const WHITE = '#FFFFFF';
const GOLD = '#FFD98A';

/** O nome no globo é desenhado com a fonte da marca: o quadro espera ela chegar. */
export const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('natal3d: fontes'));
  useEffect(() => {
    let alive = true;
    fontsReady().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready;
};

/**
 * Reel de Natal num plano só: uma luzinha cai do céu, passa por casa, panetone, presente e abraço, e vira a estrela da árvore.
 * Os tempos são fixos (timeline.ts) porque imagem, trilha e sons seguem a mesma batida.
 */
export const Natal3D: React.FC<Props> = (props) => {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const ready = useFonts();
  const final = getRemotionEnvironment().isRendering;
  // Na prévia, menos da metade do tamanho e um instante por quadro: o suficiente para tocar sem engasgar.
  const [w, h] = final ? [width, height] : [Math.round(width * 0.4), Math.round(height * 0.4)];
  const fade = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (DURATION - t) / 0.3));
  const draw = useCallback<DrawGl>((scope, cw, ch) => drawNatal(scope, cw, ch, { time: t, fps, samples: final ? 10 : 1, fade: 1, stateAt }), [t, fps, final]);

  return (
    <AbsoluteFill style={{ background: '#1A0F45' }}>
      <AbsoluteFill style={{ opacity: Math.max(0.0, fade) }}>
        {ready ? <GlCanvas width={w} height={h} draw={draw} style={{ width, height }} /> : null}
      </AbsoluteFill>
      <AbsoluteFill style={{ textShadow: `0 ${height * 0.002}px ${height * 0.018}px rgba(20,6,70,.75)` }}>
        <Title t={t} at={0.3} until={4.1} text={props.hook} top={0.125} size={104} color={WHITE} />
        <Title t={t} at={1.25} until={4.1} text={props.hook2} top={0.185} size={104} color={GOLD} />
        <Title t={t} at={5} until={8.4} text={props.home} top={0.14} size={112} color={WHITE} />
        <Title t={t} at={9.1} until={12.2} text={props.sweet} top={0.14} size={112} color={WHITE} />
        <Title t={t} at={10.625} until={12.2} text={props.joke} top={0.205} size={62} color={GOLD} />
        <Title t={t} at={12.9} until={14.6} text={props.gift} top={0.14} size={112} color={WHITE} />
        <Title t={t} at={15.0} until={17.3} text={props.hug} top={0.14} size={112} color={WHITE} />
        <Title t={t} at={18.125} until={20.2} text={props.year} top={0.125} size={104} color={WHITE} />
        <Title t={t} at={18.75} until={20.2} text={props.year2} top={0.185} size={104} color={WHITE} />
        <Title t={t} at={20.625} until={22.6} text={props.turn} top={0.14} size={112} color={GOLD} />
        <Title t={t} at={23.75} until={99} text={props.wish} top={0.115} size={150} color={WHITE} />
        <Title t={t} at={25} until={99} text={props.sign} top={0.79} size={54} color={WHITE} />
        <Title t={t} at={26.25} until={99} text={props.credit} top={0.84} size={32} color="rgba(255,255,255,.62)" />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
