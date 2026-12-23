import React, { useCallback, useEffect, useState } from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { GlCanvas, type DrawGl } from '../core/gl';
import type { BaseMotionProps } from '../core/style-context';
import { linear } from '../morph3d/render';
import { fontsReady } from '../type/fonts';
import { ClosingLines, CoinList, DayPanel, Title } from './overlay';
import { drawObjeto } from './render';
import { SCREENS } from './timeline';

export const objeto3dSchema = z.object({
  hello: z.string().default('Oi, eu sou a').describe('Frase que termina no nome "bubbly" em 3D (0 a 4 s)'),
  day: z.string().default('Seu dia inteiro aqui.').describe('Celular com os objetos em volta (6 s)'),
  book: z.string().default('Marcar é só tocar.').describe('Toques na tela até o horário marcado (8 s)'),
  booked: z.string().default('Agendado.').describe('Calendário 3D na frente do celular (11 s)'),
  remind: z.string().default('Eu lembro cada cliente.').describe('Esteira de recados, antes do portal (14 s)'),
  answer: z.string().default('E leio a resposta.').describe('Esteira de recados, depois do portal (17 s)'),
  open: z.string().default('Abre aí.').describe('Caixa de presente fechada (26,5 s)'),
  paid: z.string().default('O sinal caiu.').describe('Moeda saindo da caixa (29 s)'),
  perks: z.array(z.string()).max(3).default(['Pix de R$ 30,00', 'Recibo enviado', 'Financeiro atualizado']).describe('Lista embaixo da moeda (até 3)'),
  allInOne: z.string().default('Tudo num app só.').describe('Mosaico de telas (32,5 s)'),
  closing: z.string().default('Seu negócio sob controle.').describe('Frase final, em cima do nome (37 s)'),
  callToAction: z.string().default('Comente BUBBLY').describe('Botão do fim'),
  bio: z.string().default('ou link na bio'),
  credit: z.string().default('Produzido pela WebCode'),
  screensFolder: z.string().default('telas/bubbly/objeto').describe(`Pasta em public/ com as telas do app: ${SCREENS.join(', ')} (.jpg). Nunca use tela com dado de cliente real`),
  background: z.string().default('#F1EFF8').describe('Cor do fundo, em #RRGGBB: clara e lisa'),
});

type Props = z.infer<typeof objeto3dSchema> & BaseMotionProps;

/** O desenho não se refaz sozinho quando a imagem chega: o quadro espera todas as telas e as fontes. */
const useScreens = (folder: string): HTMLImageElement[] | null => {
  const [images, setImages] = useState<HTMLImageElement[] | null>(null);
  const [handle] = useState(() => delayRender('objeto3d: fontes e telas'));
  useEffect(() => {
    let alive = true;
    const load = async (name: string) => {
      const img = new Image();
      img.src = staticFile(`${folder}/${name}.jpg`);
      await img.decode().catch((err) => {
        throw new Error(`objeto3d: tela "${folder}/${name}.jpg" não abriu: ${err}`);
      });
      return img;
    };
    Promise.all([fontsReady(), ...SCREENS.map(load)])
      .then(([, ...loaded]) => alive && setImages(loaded as HTMLImageElement[]))
      // No editor, pasta digitada pela metade não pode derrubar a prévia: fica a última que abriu.
      .catch((err) => getRemotionEnvironment().isRendering && cancelRender(err));
    return () => {
      alive = false;
    };
  }, [folder]);
  useEffect(() => {
    if (images) continueRender(handle);
  }, [images, handle]);
  return images;
};

/**
 * Reel inteiro num plano só: um objeto 3D sempre vira o próximo, no compasso de uma música a 120 bpm.
 * Os tempos são fixos (timeline.ts) porque imagem, trilha e sons seguem a mesma batida.
 */
export const Objeto3D: React.FC<Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const screens = useScreens(props.screensFolder);
  const t = frame / fps;
  const final = getRemotionEnvironment().isRendering;
  // Na prévia, metade do tamanho e um instante por quadro: o suficiente para tocar sem engasgar.
  const [w, h] = final ? [width, height] : [Math.round(width / 2), Math.round(height / 2)];

  const draw = useCallback<DrawGl>(
    (scope, cw, ch) => {
      if (!screens) return;
      drawObjeto(scope, cw, ch, { time: t, fps, samples: final ? 12 : 1, background: linear(props.background), screens, screensKey: screens[0].src });
    },
    [t, fps, final, screens, props.background],
  );

  return (
    <AbsoluteFill style={{ background: props.background }}>
      {screens ? <GlCanvas width={w} height={h} draw={draw} style={{ width, height }} /> : null}
      <Title t={t} at={0.5} until={3.8} text={props.hello} top={0.325} size={104} />
      <Title t={t} at={6.25} until={7.75} text={props.day} />
      <Title t={t} at={8.1} until={10.2} text={props.book} />
      <Title t={t} at={11} until={13.4} text={props.booked} />
      <Title t={t} at={14.45} until={16.65} text={props.remind} />
      <Title t={t} at={17} until={19.6} text={props.answer} />
      <DayPanel t={t} />
      <Title t={t} at={26.6} until={27.9} text={props.open} />
      <Title t={t} at={29} until={31.5} text={props.paid} />
      <CoinList t={t} items={props.perks} />
      <Title t={t} at={32.6} until={35.7} text={props.allInOne} />
      <ClosingLines t={t} closing={props.closing} action={props.callToAction} bio={props.bio} credit={props.credit} />
    </AbsoluteFill>
  );
};

