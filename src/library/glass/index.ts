import type { OverlayDef } from '../registry';
import { CameraPath, cameraPathCues, cameraPathSchema } from './CameraPath';
import { GlassCard, glassCardSchema, tapTime } from './GlassCard';
import { SceneMaterial, sceneMaterialSchema } from './materials';
import { TapCursor, tapCursorCues, tapCursorSchema } from './TapCursor';

const glassCardCues: OverlayDef['cues'] = (props) => {
  const at = tapTime(props);
  if (at === null) return [];
  return [props.content === 'chave' ? { at, sfx: 'chave' } : { at, sfx: 'toque' }];
};

/** Vidro e câmera: cartões translúcidos, viagem contínua entre telas e ponteiro que clica. */
export const glassItems: Record<string, OverlayDef> = {
  glassCard: {
    component: GlassCard,
    sfx: 'swish',
    cues: glassCardCues,
    schema: glassCardSchema,
    category: 'grafico',
    description:
      'Cartão de vidro sobre o vídeo, que desfoca o que está atrás: número com gráfico, barras, anel, botão que liga, aviso, lista, conversa, colunas, antes e depois, depoimento ou oferta. Sete acabamentos em `theme`. Use para provar com dado o que a fala diz, sem esconder o rosto. Um por vez.',
    defaultDuration: 3,
    example: { content: 'numero', title: 'Faturamento do mês', icon: 'dinheiro', value: 48250, prefix: 'R$ ', y: 0.5 },
  },
  cameraPath: {
    component: CameraPath,
    cues: cameraPathCues,
    schema: cameraPathSchema,
    category: 'grafico',
    description:
      'Câmera contínua: várias telas num espaço só e a câmera viaja de uma à outra sem corte, com desfoque de movimento. Ocupa a tela toda. Use para apresentar 2 a 6 partes de um produto numa tomada só; ponha `at` na palavra que apresenta cada parte.',
    defaultDuration: 7,
    example: {
      stops: [
        { headline: 'Sua agenda', content: 'lista', title: 'Hoje', icon: 'calendario', items: [{ label: '09:00 Ana' }, { label: '10:30 Bruno' }, { label: '14:00 Carla' }] },
        { headline: 'Seu dinheiro', content: 'numero', title: 'Recebido', icon: 'dinheiro', value: 3420, prefix: 'R$ ' },
        { headline: 'No automático', content: 'chave', title: 'Lembretes', sub: 'Enviar um dia antes', icon: 'mensagem' },
      ],
    },
  },
  sceneMaterial: {
    component: SceneMaterial,
    scene: true,
    sfx: 'whoosh-suave',
    schema: sceneMaterialSchema,
    category: 'cenario',
    description: 'Cenário: o fundo dos cartões e da câmera contínua (vidro, vidro líquido, papel, neon, cartaz ou argila). Use atrás de título, fecho ou cartão solto, com o mesmo `theme` do resto do vídeo.',
    defaultDuration: 3,
    example: { theme: 'papel' },
  },
  tapCursor: {
    component: TapCursor,
    cues: tapCursorCues,
    schema: tapCursorSchema,
    category: 'efeito',
    description:
      'Mouse ou dedo que anda pela tela e clica, com anel e som no mesmo quadro. Use por cima de uma tela ou cartão para mostrar "é só clicar aqui".',
    defaultDuration: 2.5,
    example: { pointer: 'seta', taps: [{ x: 0.35, y: 0.4, at: 0.8 }, { x: 0.6, y: 0.58, at: 1.7 }] },
  },
};
