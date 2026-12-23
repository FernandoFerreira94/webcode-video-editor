import { z } from 'zod';
import { textStyleIds } from '../library/type/styles';
import { captionHighlights } from '../library/type/caption-options';

/**
 * Formato do projeto: a fonte única da verdade.
 * O editor visual (fase 1) e o Claude via MCP (fase 2) editam este mesmo JSON.
 *
 * Tempos:
 *  - cuts[] e words[] usam segundos do VÍDEO BRUTO (source).
 *  - overlays, transitions, camera, sfx e notes usam segundos do VÍDEO FINAL (output),
 *    que é o que aparece na timeline.
 */

export const wordSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
});

export const cutSchema = z.object({ start: z.number(), end: z.number() });

export const overlaySchema = z.object({
  id: z.string(),
  type: z.string(), // chave do registry da biblioteca
  start: z.number(),
  end: z.number(),
  props: z.record(z.string(), z.any()).default({}),
  layer: z.number().default(1),
  /** Ajuste de lugar e tamanho feito arrastando no vídeo, somado à posição própria do componente. */
  place: z
    .object({
      x: z.number().min(-10).max(10).default(0).describe('Deslocamento horizontal em larguras de tela (0.1 = 10% para a direita)'),
      y: z.number().min(-10).max(10).default(0).describe('Deslocamento vertical em alturas de tela (0.1 = 10% para baixo)'),
      scale: z.number().min(0.1).max(5).default(1).describe('Tamanho (1 = original), a partir do meio da tela'),
    })
    .optional(),
});

export const transitionSchema = z.object({
  id: z.string(),
  type: z.string(), // chave do registry de transições
  at: z.number(), // momento central da transição (normalmente um corte)
  duration: z.number().default(0.4),
  props: z.record(z.string(), z.any()).default({}),
});

export const cameraSchema = z.object({
  id: z.string(),
  type: z.string(), // chave do registry de câmera
  start: z.number(),
  end: z.number(),
  props: z.record(z.string(), z.any()).default({}),
});

export const sfxSchema = z.object({
  id: z.string(),
  src: z.string(), // caminho em public/, ex: "sfx/whoosh-01.mp3"
  at: z.number(),
  volume: z.number().default(0.8),
});

export const noteSchema = z.object({
  id: z.string(),
  start: z.number(),
  end: z.number().optional(),
  elementId: z.string().optional(), // id de overlay/transition/camera marcado
  point: z.object({ x: z.number(), y: z.number() }).optional(), // 0..1 na tela
  text: z.string(),
  status: z
    .enum(['draft', 'sent', 'applied', 'rejected', 'approved'])
    .default('draft')
    .describe('approved = o Fernando viu a correção e aprovou'),
  resolution: z.string().optional(), // o que o Claude fez
  createdAt: z.string().optional(),
});

export const projectSchema = z.object({
  version: z.literal(1).default(1),
  meta: z
    .object({
      title: z.string().default('Sem título'),
      fps: z.number().default(30),
      width: z.number().default(1080),
      height: z.number().default(1920),
    })
    .default({}),
  style: z
    .object({
      preset: z.string().default('webcode'),
      overrides: z.record(z.string(), z.string()).optional(),
    })
    .default({}),
  source: z
    .object({
      src: z.string(), // caminho em public/ ou URL
      duration: z.number(),
      /** O mesmo vídeo sem o fundo (WebM transparente, sem som), feito por scripts/cutout.py. */
      cutoutSrc: z.string().optional(),
    })
    .nullable()
    .default(null),
  cuts: z.array(cutSchema).default([]),
  words: z.array(wordSchema).default([]),
  captions: z
    .object({
      enabled: z.boolean().default(true),
      position: z.enum(['bottom', 'center', 'top']).default('bottom'),
      maxWords: z.number().default(3),
      uppercase: z.boolean().default(false),
      style: z.enum(textStyleIds).default('contorno').describe('Visual da letra (mesmos estilos do elemento text)'),
      highlight: z
        .enum(captionHighlights)
        .default('cor')
        .describe('Destaque da palavra falada: cor, caixa (etiqueta atrás), karaoke (acende e fica), surgir (aparece ao falar), foco (nasce do desfoque ao falar), nenhum'),
      size: z.number().min(0).max(300).default(0).describe('Tamanho da letra em px (1080 de largura). 0 = automático'),
    })
    .default({}),
  overlays: z.array(overlaySchema).default([]),
  transitions: z.array(transitionSchema).default([]),
  camera: z.array(cameraSchema).default([]),
  sfx: z.array(sfxSchema).default([]),
  music: z.object({ src: z.string(), volume: z.number().default(0.15), duck: z.boolean().default(true).describe('Abaixa a música enquanto há fala') }).nullable().default(null),
  /** Voz: efeito/tom aplicado ao áudio do bruto (local, grátis) ou troca de voz por IA. */
  voice: z
    .object({
      preset: z.enum(['original', 'grave', 'agudo', 'radio', 'locutor', 'robo', 'eco']).default('original'),
      pitch: z.number().min(-12).max(12).default(0).describe('Semitons (+ agudo, - grave)'),
      volume: z.number().min(0).max(2).default(1),
      aiVoiceId: z.string().optional().describe('Voz da ElevenLabs para a troca por IA'),
      /** Áudio já processado (em public/), alinhado ao bruto. Quando existe, substitui o som do vídeo. */
      processedSrc: z.string().nullable().default(null),
      processedFrom: z.string().optional().describe('Configuração usada para gerar processedSrc'),
    })
    .default({}),
  notes: z.array(noteSchema).default([]),
  /** Aprovação do vídeo pelo Fernando. `of` identifica a versão aprovada: ver src/project/review.ts. */
  review: z.object({ approvedAt: z.string(), of: z.string() }).nullable().default(null),
  /** Duração fixa quando não há vídeo bruto (ex.: vitrine da biblioteca). */
  durationOverride: z.number().optional(),
});

export type Project = z.infer<typeof projectSchema>;
export type Word = z.infer<typeof wordSchema>;
export type Cut = z.infer<typeof cutSchema>;
export type Overlay = z.infer<typeof overlaySchema>;
export type Transition = z.infer<typeof transitionSchema>;
export type CameraMove = z.infer<typeof cameraSchema>;
export type Note = z.infer<typeof noteSchema>;
