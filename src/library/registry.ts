import type React from 'react';
import type { z } from 'zod';
import { Text, textSchema } from './text/Text';
import { textInSfx } from './type/animate';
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
import { brandItems } from './brand';
import { LayersExplode, layersExplodeSchema } from './layers/LayersExplode';
import { LowerThird, lowerThirdSchema } from './graphics/LowerThird';
import { Countdown, countdownSchema } from './graphics/Countdown';
import { ProgressBar, progressBarSchema } from './graphics/ProgressBar';
import { Ring, ringSchema } from './graphics/Ring';
import { EmojiRain, emojiRainSchema } from './graphics/EmojiRain';
import { Confetti, confettiSchema } from './graphics/Confetti';
import { SpeechBubble, speechBubbleSchema } from './graphics/SpeechBubble';
import { Sticker, stickerSchema } from './graphics/Sticker';
import { Notification, notificationSchema } from './graphics/Notification';
import { Versus, versusSchema } from './graphics/Versus';
import { Steps, stepsSchema } from './graphics/Steps';
import { Quote, quoteSchema } from './graphics/Quote';
import { PriceDrop, priceDropSchema } from './graphics/PriceDrop';
import { Rating, ratingSchema } from './graphics/Rating';
import { ChatBubbles, chatBubblesSchema } from './graphics/ChatBubbles';
import { Spotlight, spotlightSchema } from './graphics/Spotlight';
import { ScreenFx, screenFxSchema } from './graphics/ScreenFx';
import { Morph3D, morph3dSchema } from './morph3d/Morph3D';
import { NatalVidro, natalVidroSchema } from './natalvidro/NatalVidro';
import { AgendaNatal, agendaNatalSchema } from './natal3d/AgendaNatal';
import { Natal3D, natal3dSchema } from './natal3d/Natal3D';
import { Objeto3D, objeto3dSchema } from './objeto3d/Objeto3D';
import { glassItems } from './glass';
import { liquidItems } from './liquid';

/** `peak`: o som cresce, e o ponto mais forte dele é que deve cair em `at`. */
export type SoundCue = { at: number; sfx: string; peak?: boolean };

export type OverlayDef = {
  component: React.FC<any>;
  schema: z.ZodTypeAny;
  category: 'texto' | 'grafico' | 'imagem' | 'efeito' | 'cenario' | 'marca';
  /** Quando usar. O Claude lê isto para escolher o componente certo para cada frase. */
  description: string;
  defaultDuration: number; // segundos
  example: Record<string, unknown>;
  /** Som padrão (arquivo em public/sfx, sem extensão) usado pelos sons automáticos. */
  sfx?: string | ((props: any) => string | undefined);
  /** Sons no meio do elemento (cliques, viagens da câmera), em segundos depois da entrada. */
  cues?: (props: any, seconds: number) => SoundCue[];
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
  ...brandItems,
  ...glassItems,
  ...liquidItems,
  text: {
    component: Text,
    // O som acompanha a entrada escolhida: carimbo bate, digitar tecla.
    sfx: (props) => textInSfx(props.enter),
    schema: textSchema,
    category: 'texto',
    description:
      'Texto livre: escolha o estilo, a fonte, a entrada e a saída. Use para qualquer frase na tela; destaque a palavra-chave com *asteriscos*.',
    defaultDuration: 2.5,
    example: { text: 'Seu texto *aqui*', style: 'limpo', enter: 'surgir' },
  },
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
  layersExplode: {
    component: LayersExplode,
    sfx: 'whoosh-suave',
    schema: layersExplodeSchema,
    category: 'imagem',
    description:
      'Tela de aplicativo que abre no espaço em camadas com legenda (fundo, cabeçalho, cartões, dados, botão) e se remonta. Use para explicar como um sistema é por dentro, do que uma tela é feita, "cada detalhe pensado".',
    defaultDuration: 5,
    example: {},
  },
  ...adCards,
  ...scenes,
  lowerThird: {
    component: LowerThird,
    sfx: 'swish',
    schema: lowerThirdSchema,
    category: 'texto',
    description:
      'Tarja com nome e cargo. Use quando alguém é apresentado ou citado pela primeira vez.',
    defaultDuration: 3,
    example: { name: 'Fernando Ferreira', role: 'WebCode · @webcodeff' },
  },
  countdown: {
    component: Countdown,
    sfx: 'contagem',
    schema: countdownSchema,
    category: 'grafico',
    description:
      'Contagem regressiva 3, 2, 1. Use antes de uma revelação ou para criar expectativa.',
    defaultDuration: 1.8,
    example: { from: 3 },
  },
  progressBar: {
    component: ProgressBar,
    sfx: 'riser-curto',
    schema: progressBarSchema,
    category: 'grafico',
    description:
      'Barra de progresso que enche. Use para "quanto falta", carregamento, meta atingida.',
    defaultDuration: 2.5,
    example: { label: 'Projeto pronto', value: 87 },
  },
  ring: {
    component: Ring,
    sfx: 'riser-curto',
    schema: ringSchema,
    category: 'grafico',
    description:
      'Anel de porcentagem. Use quando a fala cita uma fatia: "8 em cada 10", "70% dos clientes".',
    defaultDuration: 2.5,
    example: { value: 72, label: 'dos clientes voltam' },
  },
  emojiRain: {
    component: EmojiRain,
    sfx: 'brilho',
    schema: emojiRainSchema,
    category: 'grafico',
    description:
      'Chuva de emojis na tela toda. Use para comemorar, exagerar uma emoção ou reagir.',
    defaultDuration: 2.5,
    example: { emojis: '🔥 💸 🚀' },
  },
  confetti: {
    component: Confetti,
    sfx: 'vitoria',
    schema: confettiSchema,
    category: 'grafico',
    description:
      'Explosão de confete. Use em conquista, resultado positivo, lançamento.',
    defaultDuration: 2.5,
    example: {},
  },
  speechBubble: {
    component: SpeechBubble,
    sfx: 'bolha',
    schema: speechBubbleSchema,
    category: 'texto',
    description:
      'Balão de fala, pensamento ou grito. Use para citar o que o cliente diz ou o que a pessoa pensa.',
    defaultDuration: 2.5,
    example: { text: 'Mas isso é caro?', variant: 'fala' },
  },
  sticker: {
    component: Sticker,
    sfx: 'pop-duplo',
    schema: stickerSchema,
    category: 'grafico',
    description:
      'Adesivo de oferta ou selo ("NOVO", "GRÁTIS"). Use para destacar promoção, novidade ou bônus.',
    defaultDuration: 2.5,
    example: { text: 'NOVO', sub: 'só hoje' },
  },
  notification: {
    component: Notification,
    sfx: 'notificacao',
    schema: notificationSchema,
    category: 'imagem',
    description:
      'Notificação de celular descendo do topo. Use para mensagem recebida, venda feita, alerta.',
    defaultDuration: 2.5,
    example: { app: 'Pix', title: 'Você recebeu R$ 2.500', message: 'Cliente novo · agora', icon: '💰' },
  },
  versus: {
    component: Versus,
    sfx: 'boom',
    schema: versusSchema,
    category: 'grafico',
    description:
      'Confronto entre dois lados com "VS". Use para comparar duas opções, antes e depois, nós e eles.',
    defaultDuration: 3,
    example: { left: 'Planilha', right: 'Sistema', leftSub: '4 horas', rightSub: '4 minutos', winner: 'right' },
  },
  steps: {
    component: Steps,
    sfx: 'click',
    schema: stepsSchema,
    category: 'grafico',
    description:
      'Linha do tempo com etapas numeradas. Use para explicar um processo em ordem.',
    defaultDuration: 3,
    example: { items: ['Briefing', 'Protótipo', 'Entrega'] },
  },
  quote: {
    component: Quote,
    sfx: 'whoosh-suave',
    schema: quoteSchema,
    category: 'texto',
    description:
      'Citação com aspas e autor. Use para depoimento de cliente ou frase de referência.',
    defaultDuration: 3.5,
    example: { text: 'Em duas semanas o sistema já estava no ar.', author: 'Cliente WebCode' },
  },
  priceDrop: {
    component: PriceDrop,
    sfx: 'registradora',
    schema: priceDropSchema,
    category: 'grafico',
    description:
      'De/por: preço antigo riscado e o novo contando. Use em oferta, desconto, economia.',
    defaultDuration: 3,
    example: { from: 4900, to: 2900, label: 'à vista' },
  },
  rating: {
    component: Rating,
    sfx: 'plim',
    schema: ratingSchema,
    category: 'grafico',
    description:
      'Estrelas de avaliação. Use para nota, satisfação, prova social.',
    defaultDuration: 2.5,
    example: { value: 4.5, label: '4,5 no Google' },
  },
  chatBubbles: {
    component: ChatBubbles,
    sfx: 'mensagem',
    schema: chatBubblesSchema,
    category: 'imagem',
    description:
      'Conversa de aplicativo, mensagem por mensagem. Use para diálogo com cliente ou pergunta e resposta.',
    defaultDuration: 3.5,
    example: { messages: [{ text: 'Vocês fazem app?' }, { text: 'Fazemos, web e mobile 🚀', me: true }, { text: 'Quanto tempo leva?' }] },
  },
  spotlight: {
    component: Spotlight,
    sfx: 'sub-hit',
    schema: spotlightSchema,
    category: 'efeito',
    description:
      'Holofote: escurece tudo menos um círculo. Use para apontar um detalhe do rosto ou da tela.',
    defaultDuration: 2,
    example: { x: 0.5, y: 0.36 },
  },
  screenFx: {
    component: ScreenFx,
    schema: screenFxSchema,
    category: 'efeito',
    description:
      'Efeito de imagem sobre o vídeo inteiro: vinheta, grão, barras de cinema, chuva, neve, VHS e outros. Use para dar clima a um trecho; costuma durar o trecho todo.',
    defaultDuration: 4,
    example: { kind: 'vinheta' },
  },
  bubblyNatal3d: {
    component: Natal3D,
    schema: natal3dSchema,
    category: 'marca',
    description:
      'Reel de Natal da Bubbly inteiro (30 s, em pé, sem voz), de noite e com neve: uma luzinha cai do céu, acende a casa, que vira panetone, presente, coração de bengalas e árvore dentro de um globo com a Bolha de gorro. Use sozinho, com a trilha music/natal-bubbly.mp3; parta de projects/bubbly-natal-luz.',
    defaultDuration: 30,
    example: {},
  },
  bubblyAgendaNatal: {
    component: AgendaNatal,
    schema: agendaNatalSchema,
    category: 'marca',
    description:
      'Reel de Natal da Bubbly inteiro (30 s, em pé), rápido, com uma troca de cena por compasso a 121 bpm: a Bolha de gorro pula na batida e a agenda da noite vira casa, panetone, presente, abraço e árvore; no fim, Topete, Rabo de cavalo, Dino, Boné, Barba e a Bubbly falam em 3D. Use sozinho, com a trilha music/natal-agenda.mp3 e as falas de voz/natal; parta de projects/bubbly-agenda-natal. Aceita "Jingle Bell Rock" a partir de 0:06 no lugar da trilha.',
    defaultDuration: 30,
    example: {},
  },
  bubblyNatalVidro: {
    component: NatalVidro,
    schema: natalVidroSchema,
    category: 'marca',
    description:
      'Story de Natal da Bubbly inteiro (15 s, em pé): a mascote de gorro dentro de uma bola de vidro, na frente de uma árvore de luzes desfocadas; as frases são letras de vidro que derretem uma na outra, a bola estoura no "Feliz Natal" e a assinatura entra numa placa. Use com music/natal-pop.mp3, que segue os mesmos tempos.',
    defaultDuration: 15,
    example: {},
  },
  bubblyObjeto3d: {
    component: Objeto3D,
    schema: objeto3dSchema,
    category: 'marca',
    description:
      'Reel inteiro da Bubbly (40 s, em pé, sem voz) em que um objeto 3D sempre vira o próximo: gota, nome, celular, calendário, esteira de recados, agenda do dia, caixa com a moeda, mosaico e nome. Use sozinho, com a trilha music/objeto-bubbly.mp3; parta de projects/modelo-objeto-3d-bubbly.',
    defaultDuration: 40,
    example: {},
  },
  morph3d: {
    component: Morph3D,
    sfx: 'whoosh-suave',
    schema: morph3dSchema,
    category: 'grafico',
    description:
      'Objeto 3D que se deforma e vira outro, sem corte: celular vira notebook, monitor, tablet ou relógio (e a volta), com a tela funcionando o tempo todo. Com viaDevice ele passa por três aparelhos num movimento só (celular, tablet e computador). Use quando a fala troca de um assunto para outro ("no celular... e no computador"); ponha morphAt na palavra que faz a troca e um som "whoosh-longo" no mesmo instante.',
    defaultDuration: 4.5,
    example: { fromLabel: 'Celular', toLabel: 'Computador', morphAt: 1.1 },
  },
};
