import React from 'react';
import { AbsoluteFill, interpolate, random } from 'remotion';
import { z } from 'zod';
import type { StyleTokens } from '../core/tokens';
import { bell, sweep, whip, whipSpeed } from '../core/motion';
import { coverShift, coverSpin, motionBlur } from '../core/motion-blur';
import { brandTransitions } from '../brand/transitions';
import { extraTransitions } from './extra';
import { layerTransitions } from './layers';
import { fastTransitions } from './fast';
import { lensFor } from './fast/lens';
import { sheet } from './surface';
import { bendTransitions, liquidTransitions } from './warp';

/**
 * Transições próprias. Cada uma recebe p de 0 a 1 ao longo da janela;
 * p = 0.5 é o instante do corte (onde a imagem troca).
 *  - videoStyle: transforma a camada do vídeo (o rosto/bruto).
 *  - Overlay: desenha por cima (flash, cortina, íris...).
 *  - Scenes: redesenha a tela inteira (vídeo e elementos) com a cena de antes e a de depois ao mesmo tempo.
 */
/** Um plano da tela, com fundo transparente: cenário, vídeo ou um elemento. */
export type SceneLayer = { key: string; node: React.ReactNode };
export type ScenesProps = {
  p: number;
  props: any;
  tokens: StyleTokens;
  width: number;
  height: number;
  /** Duração da janela em quadros: mede quanto se anda por quadro, para o rastro ter o tamanho certo. */
  frames?: number;
  /** Tela inteira de antes do corte; depois dele fica parada no último quadro. Pode ser desenhada várias vezes. */
  before: React.ReactNode;
  /** Tela inteira de depois do corte; antes dele fica parada no primeiro quadro. */
  after: React.ReactNode;
  /** As mesmas telas separadas em planos, do fundo para a frente. Opcional: a prévia da biblioteca não tem. */
  beforeLayers?: SceneLayer[];
  afterLayers?: SceneLayer[];
};
export type TransitionDef = {
  description: string;
  schema: z.ZodTypeAny;
  videoStyle?: (p: number, props: any, ctx: { width: number; height: number }) => React.CSSProperties;
  Overlay?: React.FC<{ p: number; props: any; tokens: StyleTokens }>;
  Scenes?: React.FC<ScenesProps>;
  /** Som padrão em public/sfx (sem extensão) para os sons automáticos. */
  sfx?: string;
  /** Segundos ao entrar pelo painel e na prévia. Sem isto, 0.4. */
  defaultDuration?: number;
};

// Rastro em direção ao centro (zoom) e em arco (giro): o desfoque comum borra igual para todos os lados.
const zoomLens = lensFor('zoom', (p, props) => bell(p) * 0.6 * (props.amount ?? 0.45));
// O zoom do mergulho acelera até o corte: o rastro acompanha a velocidade dele, e não a posição.
const throughLens = lensFor('zoom', (p) => Math.pow(1 - Math.abs(1 - 2 * p), 2) * 0.24);
const spinLens = lensFor('spin', (p, props) => whipSpeed(p, 2.2) * 0.62 * Math.min(1.5, Math.abs(props.turns ?? 0.5) * 2));

export const transitions: Record<string, TransitionDef> = {
  flash: {
    sfx: 'impact',
    description: 'Clarão branco rápido no corte. Bom para mudar de assunto com energia.',
    schema: z.object({ color: z.string().default('#FFFFFF') }),
    Overlay: ({ p, props }) => (
      <AbsoluteFill style={{ background: props.color ?? '#FFFFFF', opacity: Math.pow(bell(p), 2) }} />
    ),
  },
  whipPan: {
    sfx: 'whoosh',
    description: 'Chicote lateral com desfoque de movimento. Passa sensação de velocidade.',
    schema: z.object({ direction: z.enum(['left', 'right']).default('left') }),
    videoStyle: (p, props, { width }) => {
      const { t, cover } = whip(p);
      const dir = props.direction === 'right' ? -1 : 1;
      return { transform: `translateX(${dir * t * 0.34 * width}px) scale(${coverShift(cover, 0.34)})`, filter: motionBlur('x', whipSpeed(p) * 64) };
    },
  },
  zoomBlur: {
    sfx: 'whoosh-grave',
    description: 'Zoom para dentro com desfoque e volta. Enfatiza uma virada na fala.',
    schema: z.object({ amount: z.number().default(0.45) }),
    videoStyle: (p, props) => ({
      transform: `scale(${1 + bell(p) * (props.amount ?? 0.45)})`,
      filter: `${zoomLens.filter(p, props)} brightness(${1 + bell(p) * 0.3})`,
    }),
    Overlay: zoomLens.Defs,
  },
  colorWipe: {
    sfx: 'swipe',
    description: 'Cortina diagonal na cor da marca que atravessa a tela.',
    schema: z.object({ color: z.enum(['primary', 'accent', 'text']).default('primary') }),
    Overlay: ({ p, props, tokens }) => {
      const x = interpolate(sweep(p), [0, 1], [-96, 96]);
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              inset: '-40%',
              ...sheet(tokens.colors[props.color as 'primary'] ?? tokens.colors.primary, 90),
              transform: `translateX(${x}%) skewX(-18deg)`,
            }}
          />
        </AbsoluteFill>
      );
    },
  },
  iris: {
    sfx: 'whoosh-grave',
    description: 'Íris: um círculo fecha a imagem e reabre no novo trecho.',
    schema: z.object({ color: z.string().default('#000000') }),
    Overlay: ({ p, props }) => {
      // Passa do zero: no corte nem a beira iluminada pode deixar um ponto aberto no meio.
      const r = interpolate(bell(p), [0, 1], [150, -4]);
      const color = props.color ?? '#000';
      return (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, transparent ${r - 9}%, rgba(0,0,0,0.5) ${r}%, rgba(255,255,255,0.75) ${r + 0.3}%, ${color} ${r + 1.2}%)`,
          }}
        />
      );
    },
  },
  glitch: {
    sfx: 'glitch',
    description: 'Falha digital: separação de cores e tremida curta. Bom para humor ou "erro".',
    schema: z.object({ intensity: z.number().default(1) }),
    videoStyle: (p, props) => {
      const b = bell(p) * (props.intensity ?? 1);
      const seed = Math.floor(p * 24);
      const jx = (random(`gx${seed}`) - 0.5) * 60 * b;
      return {
        transform: `translateX(${jx}px)`,
        filter: `drop-shadow(${14 * b}px 0 0 rgba(255,0,60,0.8)) drop-shadow(${-14 * b}px 0 0 rgba(0,220,255,0.8)) contrast(${1 + b * 0.5})`,
      };
    },
    Overlay: ({ p }) => {
      const b = bell(p);
      const seed = Math.floor(p * 24);
      return (
        <AbsoluteFill style={{ opacity: b * 0.6 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${random(`gy${seed}-${i}`) * 100}%`,
                height: 4 + random(`gh${seed}-${i}`) * 30,
                background: i % 2 ? 'rgba(255,0,60,0.5)' : 'rgba(0,220,255,0.5)',
              }}
            />
          ))}
        </AbsoluteFill>
      );
    },
  },
  slideUp: {
    sfx: 'whoosh',
    description: 'Empurra a imagem para cima e o próximo trecho entra por baixo.',
    schema: z.object({}),
    videoStyle: (p, _props, { height }) => {
      const { t, cover } = whip(p);
      return { transform: `translateY(${t * 0.24 * height}px) scale(${coverShift(cover, 0.24)})`, filter: motionBlur('y', whipSpeed(p) * 40) };
    },
  },
  spin: {
    sfx: 'whoosh-giro',
    description: 'Giro rápido com zoom e desfoque. Muda de cenário ou de assunto com muita energia.',
    schema: z.object({ turns: z.number().default(0.5).describe('Voltas até o corte (0.5 = meia volta)') }),
    videoStyle: (p, props, { width, height }) => {
      // Gira até o corte e chega do outro lado ainda girando no mesmo sentido: parece um movimento só.
      const { t, cover } = whip(p, 2.2);
      const turn = (props.turns ?? 0.5) * 360;
      return {
        transform: `rotate(${-t * turn}deg) scale(${coverSpin(cover * turn, width, height) + bell(p) * 0.1})`,
        filter: spinLens.filter(p, props) || undefined,
      };
    },
    Overlay: spinLens.Defs,
  },
  blurDip: {
    sfx: 'whoosh-grave',
    description: 'A imagem desfoca e escurece, e volta nítida no novo trecho. Transição calma, para mudar de assunto sem susto.',
    schema: z.object({ dark: z.number().min(0).max(1).default(0.55).describe('Quanto escurece no meio (0 a 1)') }),
    videoStyle: (p, props) => ({
      transform: `scale(${1 + bell(p) * 0.08})`,
      filter: `blur(${bell(p) * 34}px) brightness(${1 - bell(p) * (props.dark ?? 0.55)})`,
    }),
  },
  lightLeak: {
    sfx: 'shimmer',
    description: 'Vazamento de luz quente que atravessa a tela, como filme de cinema. Bom para abrir um bloco ou dar tom emocional.',
    schema: z.object({ color: z.enum(['primary', 'accent']).default('accent') }),
    videoStyle: (p) => ({ filter: `brightness(${1 + bell(p) * 0.5}) saturate(${1 + bell(p) * 0.4})` }),
    Overlay: ({ p, props, tokens }) => {
      const c = tokens.colors[(props.color ?? 'accent') as 'accent'] ?? tokens.colors.accent;
      const x = interpolate(p, [0, 1], [-40, 140]);
      return (
        <AbsoluteFill
          style={{
            mixBlendMode: 'screen',
            opacity: Math.pow(bell(p), 0.7),
            background: `radial-gradient(ellipse 70% 90% at ${x}% 40%, #fff 0%, ${c} 22%, ${tokens.colors.primary}99 48%, transparent 74%)`,
          }}
        />
      );
    },
  },
  doors: {
    sfx: 'thud',
    description: 'Duas portas fecham sobre a imagem e reabrem no novo trecho. Marca claramente o começo de um capítulo.',
    schema: z.object({
      color: z.enum(['surface', 'primary', 'accent', 'bg']).default('surface'),
      axis: z.enum(['horizontal', 'vertical']).default('horizontal').describe('horizontal = fecham de cima e de baixo'),
    }),
    Overlay: ({ p, props, tokens }) => {
      const closed = interpolate(bell(p), [0, 0.85, 1], [0, 1, 1]);
      const color = tokens.colors[(props.color ?? 'surface') as 'surface'] ?? tokens.colors.surface;
      const vertical = props.axis === 'vertical';
      const panel = (first: boolean): React.CSSProperties => ({
        position: 'absolute',
        ...sheet(color, vertical ? (first ? 270 : 90) : first ? 0 : 180),
        ...(vertical
          ? { top: 0, bottom: 0, width: '50.5%', [first ? 'left' : 'right']: 0, transform: `translateX(${(first ? -1 : 1) * (1 - closed) * 101}%)` }
          : { left: 0, right: 0, height: '50.5%', [first ? 'top' : 'bottom']: 0, transform: `translateY(${(first ? -1 : 1) * (1 - closed) * 101}%)` }),
        // O filete na borda faz as portas lerem como objeto, não como tela preta.
        boxShadow: `0 0 0 3px ${tokens.colors.primary}, 0 0 110px rgba(0,0,0,0.6)`,
      });
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <div style={panel(true)} />
          <div style={panel(false)} />
        </AbsoluteFill>
      );
    },
  },
  blinds: {
    sfx: 'swipe',
    description: 'Persiana: faixas na cor da marca fecham em cascata e abrem. Ritmo de vinheta, bom entre itens de uma lista.',
    schema: z.object({ color: z.enum(['primary', 'accent', 'surface']).default('primary'), count: z.number().min(3).max(12).default(6) }),
    Overlay: ({ p, props, tokens }) => {
      const n = Math.round(props.count ?? 6);
      const color = tokens.colors[(props.color ?? 'primary') as 'primary'] ?? tokens.colors.primary;
      return (
        <AbsoluteFill>
          {Array.from({ length: n }).map((_, i) => {
            // Cada faixa atrasa um pouco em relação à anterior, na ida e na volta.
            const lag = (i / n) * 0.3;
            const close = sweep((p - lag * 0.5) / 0.35);
            const open = sweep((p - 0.5 - lag * 0.5) / 0.35);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${(i / n) * 100}%`,
                  height: `${100 / n + 0.2}%`,
                  ...sheet(color, 180, 0.8),
                  transform: `scaleY(${close - open})`,
                  transformOrigin: open > 0 ? '50% 100%' : '50% 0%',
                }}
              />
            );
          })}
        </AbsoluteFill>
      );
    },
  },
  zoomThrough: {
    sfx: 'whoosh',
    description: 'Mergulha para dentro da imagem e atravessa para o novo trecho. Sensação de "entrar" no assunto.',
    schema: z.object({ amount: z.number().default(2.2).describe('Zoom máximo no corte') }),
    videoStyle: (p, props) => {
      const a = props.amount ?? 2.2;
      // Antes do corte acelera para dentro; depois continua vindo de perto e assenta. Nunca fica
      // menor que a tela, senão a borda do vídeo apareceria.
      const scale = p < 0.5 ? 1 + Math.pow(p * 2, 3) * (a - 1) : 1 + Math.pow((1 - p) * 2, 3) * (a - 1) * 0.35;
      return { transform: `scale(${scale})`, filter: throughLens.filter(p, props) || undefined };
    },
    Overlay: throughLens.Defs,
  },
  ...extraTransitions,
  ...fastTransitions,
  ...brandTransitions,
  ...layerTransitions,
  ...liquidTransitions,
  ...bendTransitions,
};
