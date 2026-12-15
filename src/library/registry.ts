import type React from 'react';
import type { z } from 'zod';
import { PunchTitle, punchTitleSchema } from './text/PunchTitle';
import { SerifAccent, serifAccentSchema } from './text/SerifAccent';
import { TypeOn, typeOnSchema } from './text/TypeOn';
import { Counter, counterSchema } from './graphics/Counter';
import { BarChart, barChartSchema } from './graphics/BarChart';
import { DrawShape, drawShapeSchema } from './graphics/DrawShape';
import { IconPop, iconPopSchema } from './graphics/IconPop';
import { ListReveal, listRevealSchema } from './graphics/ListReveal';
import { ImageCard, imageCardSchema } from './graphics/ImageCard';
import { scenes } from './scenes';
import { adCards } from './ad';

export type OverlayDef = {
  component: React.FC<any>;
  schema: z.ZodTypeAny;
  category: 'texto' | 'grafico' | 'imagem' | 'cenario';
  /** Quando usar. O Claude lê isto para escolher o componente certo para cada frase. */
  description: string;
  defaultDuration: number; // segundos
  example: Record<string, unknown>;
  /** Som padrão (arquivo em public/sfx, sem extensão) usado pelos sons automáticos. */
  sfx?: string;
  /** Cenário: desenha atrás do vídeo e encaixa o rosto num quadro (campo `video` das props). */
  scene?: boolean;
  /** Só em cenários: parte que passa na frente do vídeo. */
  front?: React.FC<any>;
};

/**
 * Biblioteca de elementos de motion. Cada chave é o "type" usado em project.overlays[].
 * Para adicionar um componente: crie o arquivo, exporte componente + schema e registre aqui.
 */
export const overlays: Record<string, OverlayDef> = {
  punchTitle: {
    component: PunchTitle,
    sfx: 'impact',
    schema: punchTitleSchema,
    category: 'texto',
    description: 'Palavra de impacto que bate na tela ("CORTADO!", "PRONTO!"). Use em viradas e resultados.',
    defaultDuration: 1.2,
    example: { text: 'CORTADO!' },
  },
  serifAccent: {
    component: SerifAccent,
    sfx: 'swipe',
    schema: serifAccentSchema,
    category: 'texto',
    description: 'Frase com destaque em itálico serifado. Use para a ideia central de um trecho.',
    defaultDuration: 2,
    example: { lead: 'Aí você joga', accent: 'o bruto.' },
  },
  typeOn: {
    component: TypeOn,
    sfx: 'typing',
    schema: typeOnSchema,
    category: 'texto',
    description: 'Caixa de chat/prompt sendo digitada. Use quando a fala cita um pedido, busca ou comando.',
    defaultDuration: 2.5,
    example: { label: 'Para de pedir', text: 'edita esse vídeo' },
  },
  counter: {
    component: Counter,
    sfx: 'riser',
    schema: counterSchema,
    category: 'grafico',
    description: 'Número que conta até o valor. Use sempre que a fala citar um número, preço ou porcentagem.',
    defaultDuration: 2,
    example: { to: 100, suffix: '%', label: 'mais rápido' },
  },
  barChart: {
    component: BarChart,
    sfx: 'whoosh',
    schema: barChartSchema,
    category: 'grafico',
    description: 'Comparação em barras. Use para antes/depois ou comparar 2 a 5 opções.',
    defaultDuration: 3,
    example: {
      title: 'Tempo de edição',
      bars: [
        { label: 'Manual', value: 120 },
        { label: 'Com IA', value: 15, highlight: true },
      ],
      unit: ' min',
    },
  },
  drawShape: {
    component: DrawShape,
    sfx: 'swipe',
    schema: drawShapeSchema,
    category: 'grafico',
    description: 'Rabisco desenhado (círculo, sublinhado, seta, check, X). Use para apontar ou marcar algo na tela.',
    defaultDuration: 1.5,
    example: { shape: 'circle', x: 0.5, y: 0.4, size: 0.6 },
  },
  iconPop: {
    component: IconPop,
    sfx: 'pop',
    schema: iconPopSchema,
    category: 'grafico',
    description: 'Emoji ou ícone que salta. Use para emoção, alerta ou reforço rápido.',
    defaultDuration: 1.2,
    example: { icon: '🔥' },
  },
  listReveal: {
    component: ListReveal,
    sfx: 'click',
    schema: listRevealSchema,
    category: 'grafico',
    description: 'Lista que aparece item a item. Use quando a fala enumera passos, erros ou benefícios.',
    defaultDuration: 3,
    example: { title: 'Chutes da IA', items: ['Render falhou', 'Áudio fora de sync', 'Legenda atrasada'], variant: 'error' },
  },
  imageCard: {
    component: ImageCard,
    sfx: 'whoosh',
    schema: imageCardSchema,
    category: 'imagem',
    description: 'Imagem como cartão, tela cheia ou dentro de um celular. Use para mostrar produto, print ou B-roll.',
    defaultDuration: 2.5,
    example: { src: 'media/exemplo.svg', style: 'phone' },
  },
  ...adCards,
  ...scenes,
};
