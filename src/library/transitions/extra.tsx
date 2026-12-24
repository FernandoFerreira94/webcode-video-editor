import React from 'react';
import { AbsoluteFill, interpolate, random } from 'remotion';
import { z } from 'zod';
import { bell, sweep, through, whip, whipSpeed } from '../core/motion';
import { coverShift, motionBlur } from '../core/motion-blur';
import type { StyleTokens } from '../core/tokens';
import { glide } from './fast/motion';
import type { TransitionDef } from './index';
import { sheet } from './surface';

/**
 * Segunda leva de transições. Mesmas regras de `index.tsx`: p vai de 0 a 1 e o corte é em p = 0.5.
 * `videoStyle` só pode devolver `transform` e `filter` (é o que o renderizador aplica).
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const brand = z.enum(['primary', 'accent', 'surface', 'bg', 'text']);
const pick = (tokens: StyleTokens, name: string | undefined, fallback: keyof StyleTokens['colors']) =>
  tokens.colors[(name ?? fallback) as keyof StyleTokens['colors']] ?? tokens.colors[fallback];
/** Fecha até o corte e abre depois, com um patamar no meio para a troca não aparecer. */
const cover = (p: number, hold = 0.12) =>
  interpolate(p, [0, 0.5 - hold, 0.5 + hold, 1], [0, 1, 1, 0], clamp);

/** Quanto as faixas andam para cada lado, em px: a largura do conjunto inclinado mais a tela. */
const STRIPES_TRAVEL = 2000;

export const extraTransitions: Record<string, TransitionDef> = {
  fade: {
    sfx: 'whoosh-suave',
    description: 'Escurece até a cor escolhida e volta. A transição mais discreta: passagem de tempo ou fim de assunto.',
    schema: z.object({ color: z.enum(['preto', 'branco', 'marca']).default('preto') }),
    Overlay: ({ p, props, tokens }) => (
      <AbsoluteFill
        style={{
          background: props.color === 'branco' ? '#fff' : props.color === 'marca' ? tokens.colors.primary : '#000',
          opacity: cover(p, 0.06),
        }}
      />
    ),
  },
  whipVertical: {
    sfx: 'swish',
    description: 'Chicote vertical com desfoque: a imagem dispara para cima ou para baixo. Energia, troca rápida de cena.',
    schema: z.object({ direction: z.enum(['up', 'down']).default('up') }),
    videoStyle: (p, props, { height }) => {
      const { t, cover } = whip(p);
      const dir = props.direction === 'down' ? -1 : 1;
      return { transform: `translateY(${dir * t * 0.34 * height}px) scale(${coverShift(cover, 0.34)})`, filter: motionBlur('y', whipSpeed(p) * 64) };
    },
  },
  push: {
    sfx: 'whoosh',
    description: 'Empurrão inteiro para o lado: a cena sai e a próxima entra pelo lado oposto, sem desfoque. Passo a passo, "próximo item".',
    schema: z.object({ direction: z.enum(['left', 'right', 'down']).default('left') }),
    // As duas cenas coladas: mover só o vídeo deixava a tela vazia bem no corte.
    Scenes: ({ p, props, width, height, before, after }) => {
      const [x, y] = { left: [-width, 0], right: [width, 0], down: [0, height] }[(props.direction ?? 'left') as 'left'];
      const at = (k: number) => ({ transform: `translate(${x * k}px, ${y * k}px)` });
      return (
        <>
          <AbsoluteFill style={at(glide(p))}>{before}</AbsoluteFill>
          <AbsoluteFill style={at(glide(p) - 1)}>{after}</AbsoluteFill>
        </>
      );
    },
  },
  shrink: {
    sfx: 'pop-grave',
    description: 'A imagem encolhe como um cartão, some e a próxima cresce de volta. Tom leve e divertido.',
    schema: z.object({ rotate: z.number().default(8).describe('Giro em graus enquanto encolhe') }),
    videoStyle: (p, props) => {
      const c = cover(p, 0.02);
      return { transform: `scale(${1 - c}) rotate(${(p < 0.5 ? -1 : 1) * c * (props.rotate ?? 8)}deg)` };
    },
  },
  rgbSplit: {
    sfx: 'zap',
    description: 'As cores se separam em vermelho e ciano e a imagem satura, sem tremer. Tecnologia, IA, "bug" elegante.',
    schema: z.object({ distance: z.number().default(40).describe('Separação máxima em px') }),
    videoStyle: (p, props) => {
      const b = bell(p);
      const d = (props.distance ?? 40) * b;
      return {
        transform: `scale(${1 + b * 0.06})`,
        filter: `drop-shadow(${d}px 0 0 rgba(255,0,70,0.75)) drop-shadow(${-d}px 0 0 rgba(0,225,255,0.75)) saturate(${1 + b}) hue-rotate(${b * 40}deg)`,
      };
    },
  },
  stripes: {
    sfx: 'swish',
    description: 'Faixas diagonais nas cores da marca cruzam a tela em sequência. Vinheta rápida, abertura de bloco.',
    schema: z.object({ count: z.number().min(3).max(9).default(5) }),
    Overlay: ({ p, props, tokens }) => {
      const n = Math.round(props.count ?? 5);
      const palette = [tokens.colors.primary, tokens.colors.accent, tokens.colors.surface];
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {Array.from({ length: n }).map((_, i) => {
            // Entram espaçadas, com a da frente antes, encostam no corte (a tela fecha) e se separam de novo na saída.
            const rank = i / (n - 1);
            const x = (sweep(p) - 0.5) * 2 * (1 + 0.6 * (p < 0.5 ? 1 - rank : rank));
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  top: '-30%',
                  bottom: '-30%',
                  left: `${(i / n) * 170 - 35}%`,
                  width: `${170 / n + 12}%`,
                  ...sheet(palette[i % palette.length], 90),
                  transform: `translateX(${x * STRIPES_TRAVEL}px) skewX(-22deg)`,
                }}
              />
            );
          })}
        </AbsoluteFill>
      );
    },
  },
  bubble: {
    sfx: 'bolha',
    description: 'Um círculo na cor da marca cresce de um canto, cobre tudo e encolhe no canto oposto. Simpático, bom para dicas.',
    schema: z.object({ color: brand.default('primary'), from: z.enum(['bottomLeft', 'bottomRight', 'center']).default('bottomLeft') }),
    Overlay: ({ p, props, tokens }) => {
      const origin = { bottomLeft: [0, 100], bottomRight: [100, 100], center: [50, 50] }[(props.from ?? 'bottomLeft') as 'center'];
      const at = p < 0.5 ? origin : [100 - origin[0], 100 - origin[1]];
      const r = cover(p, 0.08) * 160;
      const color = pick(tokens, props.color, 'primary');
      // Bola, e não disco: a luz fica no meio e a beira escurece, com a sombra caindo no vídeo.
      return (
        <AbsoluteFill style={{ filter: 'drop-shadow(0 0 50px rgba(0,0,0,0.5))' }}>
          <AbsoluteFill style={{ background: color, clipPath: `circle(${r}% at ${at[0]}% ${at[1]}%)` }}>
            <AbsoluteFill style={{ background: `radial-gradient(circle farthest-corner at ${at[0]}% ${at[1]}%, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) ${r * 0.45}%, rgba(0,0,0,0) ${r * 0.55}%, rgba(0,0,0,0.3) ${Math.max(1, r * 0.95)}%)` }} />
          </AbsoluteFill>
        </AbsoluteFill>
      );
    },
  },
  curtain: {
    sfx: 'whoosh-longo',
    description: 'Cortina em duas camadas de cor que desce (ou sobe) e passa direto. Troca de capítulo com a cara da marca.',
    schema: z.object({ direction: z.enum(['down', 'up']).default('down') }),
    Overlay: ({ p, props, tokens }) => {
      const dir = props.direction === 'up' ? -1 : 1;
      const layer = (delay: number, color: string) => (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            ...sheet(color, dir > 0 ? 180 : 0),
            transform: `translateY(${dir * interpolate(sweep((p - delay) / 0.8), [0, 1], [-105, 105])}%)`,
          }}
        />
      );
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {layer(0, tokens.colors.accent)}
          {layer(0.1, tokens.colors.primary)}
          {layer(0.2, tokens.colors.surface)}
        </AbsoluteFill>
      );
    },
  },
  checker: {
    sfx: 'rufar',
    description: 'Quadradinhos surgem em onda até cobrir a tela e somem na mesma onda. Mosaico, cara de jogo ou de dados.',
    schema: z.object({ color: brand.default('surface'), cols: z.number().min(3).max(10).default(6) }),
    Overlay: ({ p, props, tokens }) => {
      const cols = Math.round(props.cols ?? 6);
      const rows = Math.ceil((cols * 16) / 9);
      const color = pick(tokens, props.color, 'surface');
      return (
        <AbsoluteFill>
          {Array.from({ length: cols * rows }).map((_, i) => {
            const cx = i % cols;
            const cy = Math.floor(i / cols);
            const lag = ((cx + cy) / (cols + rows)) * 0.3;
            const s = interpolate(p, [lag, lag + 0.2, 0.5 + lag, 0.7 + lag], [0, 1, 1, 0], clamp);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${(cx / cols) * 100}%`,
                  top: `${(cy / rows) * 100}%`,
                  width: `${100 / cols + 0.3}%`,
                  height: `${100 / rows + 0.3}%`,
                  ...sheet(color, 145, 0.55),
                  transform: `scale(${s})`,
                }}
              />
            );
          })}
        </AbsoluteFill>
      );
    },
  },
  burn: {
    sfx: 'fogo',
    description: 'Queima de filme: manchas alaranjadas crescem e estouram a imagem. Nostalgia, antes e depois, tom de cinema.',
    schema: z.object({}),
    videoStyle: (p) => ({ filter: `brightness(${1 + bell(p) * 0.9}) contrast(${1 + bell(p) * 0.3}) sepia(${bell(p) * 0.6})` }),
    Overlay: ({ p }) => {
      const b = bell(p);
      const spot = (i: number) =>
        `radial-gradient(ellipse ${30 + b * 70}% ${24 + b * 60}% at ${random(`bx${i}`) * 100}% ${random(`by${i}`) * 100}%, #fff8d0 0%, #ffb020 28%, #ff4a00 52%, transparent 74%)`;
      return <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: Math.pow(b, 0.6), background: [0, 1, 2, 3].map(spot).join(',') }} />;
    },
  },
  strobe: {
    sfx: 'obturador-triplo',
    description: 'Três piscadas secas em branco e preto. Flash de câmera, lista de fotos, ritmo de batida.',
    schema: z.object({ flashes: z.number().min(2).max(6).default(3) }),
    Overlay: ({ p, props }) => {
      const n = Math.round(props.flashes ?? 3);
      const step = Math.floor(Math.min(0.999, Math.max(0, p)) * n * 2);
      return <AbsoluteFill style={{ background: step % 2 === 0 ? '#fff' : '#000', opacity: step % 2 === 0 ? 0.92 * bell(p) + 0.08 : 0.55 * bell(p) }} />;
    },
  },
  tvOff: {
    sfx: 'tv-desliga',
    description: 'Televisão antiga desligando: a imagem vira uma linha, um ponto e religa. Encerrar assunto, piada, "chega".',
    schema: z.object({}),
    videoStyle: (p) => {
      const c = cover(p, 0.04);
      const sy = interpolate(c, [0, 0.6, 1], [1, 0.012, 0.012]);
      const sx = interpolate(c, [0, 0.6, 1], [1, 1, 0.02]);
      return { transform: `scale(${sx}, ${sy})`, filter: `brightness(${1 + c * 3})` };
    },
    Overlay: ({ p }) => <AbsoluteFill style={{ background: '#000', opacity: interpolate(cover(p, 0.04), [0.8, 1], [0, 1], clamp) }} />,
  },
  shakeCut: {
    sfx: 'boom',
    description: 'Tremor forte com desfoque em cima do corte, como um soco na câmera. Impacto, revelação, susto.',
    schema: z.object({ intensity: z.number().default(1) }),
    videoStyle: (p, props) => {
      const b = bell(p) * (props.intensity ?? 1);
      const seed = Math.floor(p * 30);
      return {
        transform: `translate(${(random(`sx${seed}`) - 0.5) * 120 * b}px, ${(random(`sy${seed}`) - 0.5) * 90 * b}px) rotate(${(random(`sr${seed}`) - 0.5) * 8 * b}deg) scale(${1 + b * 0.27})`,
        filter: `blur(${b * 10}px) contrast(${1 + b * 0.4})`,
      };
    },
  },
  flip: {
    sfx: 'whoosh-giro',
    description: 'A tela vira como uma carta e o outro lado é a próxima cena. Antes e depois, dois lados de uma ideia.',
    schema: z.object({ axis: z.enum(['y', 'x']).default('y') }),
    videoStyle: (p, props) => {
      const deg = -through(p, 2) * 90;
      return {
        transform: `perspective(1600px) rotate${props.axis === 'x' ? 'X' : 'Y'}(${deg}deg) scale(${1 - bell(p) * 0.12})`,
        filter: `brightness(${1 - bell(p) * 0.45})`,
      };
    },
  },
  negative: {
    sfx: 'zap',
    description: 'A imagem vira negativo por um instante. Choque, plot twist, "e se fosse o contrário?".',
    schema: z.object({}),
    videoStyle: (p) => {
      const on = p > 0.3 && p < 0.7 ? 1 : 0;
      return { filter: `invert(${on}) hue-rotate(${on * 180}deg) contrast(${1 + bell(p) * 0.3})`, transform: `scale(${1 + bell(p) * 0.05})` };
    },
  },
  dream: {
    sfx: 'harpa',
    description: 'Brilho de sonho: a imagem clareia, satura e desfoca de leve. Lembrança, imaginação, "imagina só".',
    schema: z.object({}),
    videoStyle: (p) => ({
      transform: `scale(${1 + bell(p) * 0.12})`,
      filter: `blur(${bell(p) * 14}px) brightness(${1 + bell(p) * 0.6}) saturate(${1 + bell(p) * 0.8})`,
    }),
    Overlay: ({ p }) => (
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.9), rgba(255,220,240,0.5) 55%, rgba(200,210,255,0.35))', opacity: Math.pow(bell(p), 1.5) * 0.85 }} />
    ),
  },
  stretch: {
    sfx: 'elastico',
    description: 'A imagem estica como elástico para os lados e solta na próxima cena. Humor, exagero, velocidade de desenho animado.',
    schema: z.object({ amount: z.number().default(3).describe('Quanto estica na horizontal') }),
    videoStyle: (p, props) => {
      const b = Math.pow(bell(p), 2);
      return { transform: `scale(${1 + b * ((props.amount ?? 3) - 1)}, ${1 + b * 0.05}) skewX(${(p < 0.5 ? 1 : -1) * b * 14}deg)`, filter: `blur(${b * 12}px)` };
    },
  },
  scan: {
    sfx: 'scanner',
    description: 'Uma linha de luz varre a tela de cima a baixo e a cena troca atrás dela. Scanner, análise, IA processando.',
    schema: z.object({ color: z.enum(['primary', 'accent']).default('accent') }),
    videoStyle: (p) => ({ filter: `brightness(${1 + bell(p) * 0.25})` }),
    Overlay: ({ p, props, tokens }) => {
      const c = pick(tokens, props.color, 'accent');
      const y = interpolate(sweep((p - 0.1) / 0.8), [0, 1], [-10, 110]);
      return (
        <AbsoluteFill style={{ opacity: Math.min(1, bell(p) * 3) }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: `${y - 22}%`, height: '22%', background: `linear-gradient(180deg, transparent, ${c}55)` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: `${y}%`, height: 8, background: '#fff', boxShadow: `0 0 40px 14px ${c}` }} />
        </AbsoluteFill>
      );
    },
  },
  slices: {
    sfx: 'swish-duplo',
    description: 'Fatias verticais descem e sobem alternadas, fecham a tela e abrem de novo. Mais elaborada, para abrir um bloco importante.',
    schema: z.object({ color: brand.default('surface'), count: z.number().min(3).max(10).default(5) }),
    Overlay: ({ p, props, tokens }) => {
      const n = Math.round(props.count ?? 5);
      const color = pick(tokens, props.color, 'surface');
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {Array.from({ length: n }).map((_, i) => {
            const lag = (i / n) * 0.16;
            const c = sweep((p - lag) / 0.36) + sweep((p - 0.5 - lag) / 0.34);
            const dir = i % 2 ? 1 : -1;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${(i / n) * 100}%`,
                  width: `${100 / n + 0.3}%`,
                  background: color,
                  borderLeft: `3px solid ${tokens.colors.primary}`,
                  transform: `translateY(${dir * (c - 1) * -101}%)`,
                }}
              />
            );
          })}
        </AbsoluteFill>
      );
    },
  },
  ripple: {
    sfx: 'gota',
    description: 'Anéis se abrem do centro como onda na água e a imagem ondula junto. Ideia que se espalha, alcance, eco.',
    schema: z.object({ color: z.enum(['primary', 'accent', 'text']).default('accent') }),
    videoStyle: (p) => ({ transform: `scale(${1 + (1 + Math.sin(p * Math.PI * 4)) * 0.04 * bell(p)})`, filter: `blur(${bell(p) * 8}px)` }),
    Overlay: ({ p, props, tokens }) => {
      const c = pick(tokens, props.color, 'accent');
      return (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {[0, 0.15, 0.3].map((lag) => {
            const r = 1 - Math.pow(1 - interpolate(p, [lag, lag + 0.7], [0, 1], clamp), 1.5);
            return (
              <div
                key={lag}
                style={{
                  position: 'absolute',
                  width: 2600 * r,
                  height: 2600 * r,
                  borderRadius: '50%',
                  border: `${60 * (1 - r) + 4}px solid ${c}`,
                  opacity: (1 - r) * Math.min(1, r * 8),
                }}
              />
            );
          })}
        </AbsoluteFill>
      );
    },
  },
  speedLines: {
    sfx: 'laser',
    description: 'Linhas de velocidade de mangá saem do centro com um zoom seco. Ação, urgência, "olha isso".',
    schema: z.object({ color: z.enum(['text', 'primary', 'accent']).default('text') }),
    videoStyle: (p) => ({ transform: `scale(${1 + bell(p) * 0.3})`, filter: `blur(${bell(p) * 6}px)` }),
    Overlay: ({ p, props, tokens }) => {
      const c = pick(tokens, props.color, 'text');
      return (
        <AbsoluteFill
          style={{
            opacity: Math.min(1, bell(p) * 1.6),
            background: `repeating-conic-gradient(from ${Math.floor(p * 20) * 7}deg at 50% 42%, ${c} 0deg 1.2deg, transparent 1.2deg 7deg)`,
            maskImage: 'radial-gradient(circle at 50% 42%, transparent 22%, #000 62%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 42%, transparent 22%, #000 62%)',
          }}
        />
      );
    },
  },
  colorFlash: {
    sfx: 'sub-hit',
    description: 'A imagem é tingida pela cor da marca e ganha contraste por um instante. Batida forte sem tirar o rosto da tela.',
    schema: z.object({ color: z.enum(['primary', 'accent']).default('primary') }),
    videoStyle: (p) => ({ filter: `grayscale(${bell(p)}) contrast(${1 + bell(p) * 0.6})`, transform: `scale(${1 + bell(p) * 0.07})` }),
    Overlay: ({ p, props, tokens }) => (
      <AbsoluteFill style={{ background: pick(tokens, props.color, 'primary'), mixBlendMode: 'multiply', opacity: Math.pow(bell(p), 0.5) }} />
    ),
  },
};
