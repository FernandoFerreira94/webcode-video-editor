import type { OverlayDef } from '../registry';
import { LiquidIsland, liquidIslandCues, liquidIslandSchema } from './LiquidIsland';
import { LiquidLens, liquidLensCues, liquidLensSchema } from './LiquidLens';
import { LiquidSplit, liquidSplitCues, liquidSplitSchema } from './LiquidSplit';
import { LiquidText, liquidTextSchema } from './LiquidText';

/** Vidro líquido: entorta de verdade o vídeo que está atrás. O cartão é o `glassCard` com `theme: "liquido"`. */
export const liquidItems: Record<string, OverlayDef> = {
  liquidLens: {
    component: LiquidLens,
    sfx: 'gota',
    cues: liquidLensCues,
    schema: liquidLensSchema,
    category: 'efeito',
    description: 'Lente de vidro líquido que passeia pela tela e aumenta o que está embaixo. Use por cima de uma tela, print ou produto para mostrar um detalhe: "repara nesse botão", "olha o valor". Precisa de algo com detalhe atrás.',
    defaultDuration: 3,
    example: { stops: [{ x: 0.32, y: 0.4, at: 0 }, { x: 0.66, y: 0.56, at: 1.6 }] },
  },
  liquidSplit: {
    component: LiquidSplit,
    sfx: 'pop-grave',
    cues: liquidSplitCues,
    schema: liquidSplitSchema,
    category: 'grafico',
    description: 'Uma gota de vidro que se divide em 2 a 5, cada uma com seu texto (ou várias que viram uma). Use para "um sistema que faz tudo isso", partes de um serviço, ou "tudo num lugar só" com mode juntar. Ponha morphAt na palavra da virada.',
    defaultDuration: 3.5,
    example: { title: 'Um sistema', items: [{ label: 'Agenda', icon: 'calendario' }, { label: 'Pagamento', icon: 'dinheiro' }, { label: 'WhatsApp', icon: 'mensagem' }] },
  },
  liquidIsland: {
    component: LiquidIsland,
    sfx: 'notificacao',
    cues: liquidIslandCues,
    schema: liquidIslandSchema,
    category: 'grafico',
    description: 'Ilha de vidro que abre no alto com um aviso e solta uma gota com o resultado, como a do iPhone. Use para venda, mensagem ou tarefa pronta sem tapar o rosto.',
    defaultDuration: 3,
    example: { title: 'Pix recebido', sub: 'Ana · agora', icon: 'dinheiro', result: 'R$ 80', y: 0.4 },
  },
  liquidText: {
    component: LiquidText,
    sfx: 'gota',
    schema: liquidTextSchema,
    category: 'texto',
    description: 'Uma ou duas palavras enormes em gel transparente, com a luz correndo pela borda. Use em abertura, nome de produto ou palavra leve ("fluido", "simples"), sobre fundo colorido ou escuro. Não serve para frase.',
    defaultDuration: 2.5,
    example: { text: 'Fluido' },
  },
};
