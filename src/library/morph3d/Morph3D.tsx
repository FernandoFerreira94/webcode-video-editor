import React, { useCallback, useEffect, useState } from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { GlCanvas, type DrawGl } from '../core/gl';
import { enter, release } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import { fontsReady } from '../type/fonts';
import { deviceIds, devices, type DeviceId } from './devices';
import { isLight } from '../scenes/base';
import { drawScene, linear } from './render';
import { drawScreen, ROWS } from './screen';
import { legAt, legsOf, poseAt, springTo } from './timeline';

export const morph3dSchema = z.object({
  fromDevice: z.enum(deviceIds).default('celular').describe('Objeto que aparece primeiro'),
  toDevice: z.enum(deviceIds).default('notebook').describe('Objeto em que ele se transforma'),
  viaDevice: z.enum(['nenhum', ...deviceIds]).default('nenhum').describe('Parada no meio do caminho: celular, depois este, depois o último. Para mostrar os três tamanhos do produto num movimento só'),
  nextAt: z.number().min(0).default(3.6).describe('Só com parada no meio: segundos depois da entrada em que ela vira o último objeto'),
  mode: z.enum(['deformar', 'particulas']).default('deformar').describe('deformar = o corpo se molda até virar o outro; particulas = desfaz em blocos que voam e montam o outro'),
  morphAt: z.number().min(0).default(1.4).describe('Segundos depois da entrada em que a transformação começa: ponha na palavra que muda de assunto'),
  morphSeconds: z.number().min(0.6).max(5).default(1.8).describe('Quanto dura a transformação. Abaixo de 1 s não dá tempo de ver a forma nascer'),
  goBack: z.boolean().default(false).describe('Depois, o segundo objeto vira o primeiro de novo'),
  backAt: z.number().min(0).default(5).describe('Segundos depois da entrada em que a volta começa'),
  fromLabel: z.string().default('').describe('Rótulo do primeiro objeto (vazio = sem rótulo)'),
  toLabel: z.string().default('').describe('Rótulo do último objeto'),
  viaLabel: z.string().default('').describe('Rótulo do objeto do meio'),
  title: z.string().default('Seu negócio').describe('Nome no topo da tela do aparelho'),
  valueLabel: z.string().default('Faturamento do mês'),
  value: z.string().default('R$ 48.250').describe('Número grande da tela; ele conta sozinho'),
  metrics: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .default([{ label: 'Pedidos', value: '326' }, { label: 'Clientes', value: '148' }, { label: 'Entregas', value: '97%' }])
    .describe('Até três números pequenos'),
  clients: z
    .array(z.object({ name: z.string(), value: z.string() }))
    .default([{ name: 'Ana Souza', value: 'R$ 180' }, { name: 'Bruno Lima', value: 'R$ 420' }, { name: 'Carla Dias', value: 'R$ 95' }, { name: 'Diego Melo', value: 'R$ 310' }])
    .describe(`Linhas da lista, que no computador vira tabela (até ${ROWS})`),
  menu: z.array(z.string()).default(['Início', 'Agenda', 'Vendas', 'Clientes', 'Ajustes']).describe('Cinco itens: ícones embaixo no celular, menu ao lado no computador'),
  fromImage: z.string().default('').describe('Imagem em public/ ou endereço para usar na primeira tela, no lugar da interface'),
  toImage: z.string().default('').describe('Imagem para a última tela'),
  viaImage: z.string().default('').describe('Imagem para a tela do meio'),
  bodyColor: z.string().default('').describe('Cor do aparelho (vazio = alumínio)'),
  turn: z.number().min(0).max(60).default(26).describe('Giro da câmera em volta do objeto, em graus'),
  turns: z.number().int().min(0).max(2).default(0).describe('Voltas completas durante a transformação (mostra as costas do objeto)'),
  size: z.number().min(0.3).max(2).default(1).describe('1 = ocupa a largura da tela'),
  backdrop: z.enum(['nenhum', 'estilo']).default('nenhum').describe('nenhum = transparente, por cima do vídeo; estilo = fundo de estúdio na cor do vídeo'),
  entrance: z.boolean().default(true).describe('Desligue quando já existe um aparelho igual na tela e este só assume o lugar dele'),
  background: z.string().default('').describe('Cor do fundo de estúdio, em #RRGGBB (vazio = cor do estilo)'),
});

type Props = z.infer<typeof morph3dSchema> & BaseMotionProps;

const ALUMINIUM = '#d3d6db';
/** Fração do quadro em que o obturador fica aberto (meia volta = cinema). */
const SHUTTER = 0.4;

/** Por onde o objeto passa, em ordem: o de partida, a parada opcional e o de chegada. */
const stopsOf = (props: Props): Stop[] => [
  { id: props.fromDevice, label: props.fromLabel, src: props.fromImage },
  ...(props.viaDevice === 'nenhum' ? [] : [{ id: props.viaDevice, label: props.viaLabel, src: props.viaImage }]),
  { id: props.toDevice, label: props.toLabel, src: props.toImage },
];
type Stop = { id: DeviceId; label: string; src: string };
type Images = Record<string, HTMLImageElement>;

/** Fontes e imagens prontas antes de desenhar: o canvas não se redesenha sozinho quando elas chegam. */
const useImages = (sources: string[]): Images | null => {
  const [images, setImages] = useState<Images | null>(null);
  const [handle] = useState(() => delayRender('morph3d: fontes e imagens'));
  const key = JSON.stringify([...new Set(sources.filter(Boolean))]);
  useEffect(() => {
    let alive = true;
    const load = async (src: string) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = /^https?:/.test(src) ? src : staticFile(src);
      try {
        await img.decode();
      } catch (err) {
        // No editor, um caminho digitado pela metade não pode derrubar a prévia: fica a interface.
        if (getRemotionEnvironment().isRendering) throw new Error(`morph3d: imagem "${src}" não abriu: ${err}`);
        return [];
      }
      return [[src, img] as const];
    };
    Promise.all([fontsReady(), ...(JSON.parse(key) as string[]).map(load)])
      .then(([, ...loaded]) => alive && setImages(Object.fromEntries(loaded.flat())))
      .catch(cancelRender);
    return () => {
      alive = false;
    };
  }, [key]);
  useEffect(() => {
    if (images) continueRender(handle);
  }, [images, handle]);
  return images;
};

/** Um objeto 3D que se deforma até virar outro, com a tela viva se reorganizando junto. */
export const Morph3D: React.FC<Props> = (props) => {
  const { morphAt, nextAt, morphSeconds, goBack, backAt, turn, turns, size, durationInFrames } = props;
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tokens = useTokens();
  const stops = stopsOf(props);
  const images = useImages(stops.map((s) => s.src));
  const t = frame / fps;

  // A volta fecha o ciclo: do último objeto direto para o primeiro.
  const path = goBack ? [...stops, stops[0]] : stops;
  const legs = legsOf(path.map((s) => s.id), [morphAt, ...(stops.length > 2 ? [nextAt] : []), backAt], morphSeconds);
  const { leg, index, p } = legAt(legs, t);
  const [here, there] = [path[index], path[index + 1]];

  const out = release(frame, durationInFrames, fps, 0.35);
  const introAt = (f: number) => (props.entrance ? enter(f, fps, 0, 'smooth') : 1);

  const draw = useCallback<DrawGl>(
    (scope, w, h) => {
      const at = (time: number) => ({ ...poseAt({ legs, turn: (turn * Math.PI) / 180, turns }, time), intro: introAt(time * fps) });
      const now = at(t);
      const moving = now.energy > 0.02 || now.intro < 0.98;
      // No editor a prévia precisa correr; no arquivo final, cada quadro rápido junta mais instantes.
      const final = getRemotionEnvironment().isRendering;
      const samples = final ? (moving ? 16 : 4) : moving ? 3 : 1;
      const poses = Array.from({ length: samples }, (_, i) => at(t + (((i + 0.5) / samples - 0.5) * SHUTTER) / fps));
      drawScene(scope, w, h, {
        poses,
        body: linear(props.bodyColor || ALUMINIUM),
        tints: [linear(tokens.colors.accent), linear(tokens.colors.primary)],
        size,
        titled: stops.some((s) => s.label),
        scatter: props.mode === 'particulas',
        labelFont: tokens.fonts.body,
        paintScreen: (canvas) =>
          drawScreen(canvas, {
            from: { id: leg.from, rig: devices[leg.from], image: images?.[here.src] },
            to: { id: leg.to, rig: devices[leg.to], image: images?.[there.src] },
            // Desfeito em blocos, não há tela para se reorganizar: a troca acontece com tudo no ar.
            rig: props.mode === 'particulas' ? devices[p < 0.5 ? leg.from : leg.to] : now.rig,
            p: props.mode === 'particulas' ? Number(p >= 0.5) : p,
            t,
            tokens,
            quality: final ? 'final' : 'preview',
            data: { title: props.title, value: props.value, valueLabel: props.valueLabel, metrics: props.metrics, rows: props.clients, nav: props.menu },
          }),
      });
    },
    // Redesenha a cada quadro de propósito: o desenho depende do tempo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frame, images, tokens, props],
  );

  const { primary } = tokens.colors;
  const bg = props.background || tokens.colors.bg;
  const ink = props.background ? (isLight(bg) ? '#17142B' : '#FFFFFF') : tokens.colors.text;
  return (
    <AbsoluteFill>
      {props.backdrop === 'estilo' ? (
        <AbsoluteFill
          style={{
            opacity: Math.min(1, frame / 8) * out,
            background: `radial-gradient(70% 42% at 50% 47%, ${primary}40, transparent 72%), radial-gradient(80% 20% at 50% 68%, ${isLight(bg) && props.background ? '#FFFFFF' : ink}30, transparent 72%), ${bg}`,
          }}
        />
      ) : null}
      {images ? (
        <GlCanvas
          width={width}
          height={height}
          draw={draw}
          style={{ opacity: Math.min(1, introAt(frame) * 1.6) * out, transform: `translateY(${(1 - out) * 60}px) scale(${0.92 + 0.08 * out})` }}
        />
      ) : null}
      <Labels labels={[here.label, there.label]} longest={Math.max(...stops.map((s) => s.label.length), 1)} p={p} intro={introAt(frame - 6)} out={out} color={ink} />
    </AbsoluteFill>
  );
};

/** Nome do assunto: o antigo sobe e sai pela máscara enquanto o novo chega por baixo, letra por letra. */
const Labels: React.FC<{ labels: [string, string]; longest: number; p: number; intro: number; out: number; color: string }> = ({ labels, longest, p, intro, out, color }) => {
  const { width, height } = useVideoConfig();
  const tokens = useTokens();
  if (!labels.some(Boolean)) return null;
  const fontSize = Math.min(height * 0.066, (width * 0.84) / (longest * 0.62));
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: '13%', height: fontSize * 1.3, opacity: out, overflow: 'hidden', fontFamily: tokens.fonts.display, fontWeight: 900, fontSynthesis: 'none', fontSize, lineHeight: 1.3, color, letterSpacing: '-0.01em' }}>
      {labels.map((label, side) => (
        <div key={side} style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', whiteSpace: 'pre' }}>
          {[...label].map((ch, i) => {
            const d = i * 0.016;
            const y = side ? 1 - springTo(p, 0.3 + d, 0.82 + d) : -springTo(p, 0.16 + d, 0.6 + d) + (1 - intro);
            return (
              <span key={i} style={{ display: 'inline-block', transform: `translateY(${y * 110}%)`, visibility: Math.abs(y) > 0.99 ? 'hidden' : undefined }}>
                {ch}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
