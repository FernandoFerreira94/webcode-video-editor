import { z } from 'zod';
import type { TransitionDef } from '../index';
import { Dive, Roll, Swirl, Whip } from './camera';
import { Cube, Door, Flip, Jelly, Phone, Stack } from './objects';

const anyWay = z.enum(['left', 'right', 'up', 'down']).default('left').describe('Para onde a imagem corre');
const upDown = z.enum(['up', 'down']).default('up');

/**
 * Pacote "Rápidas": transições de tela inteira (vídeo e elementos), com as duas cenas em jogo.
 * Todas usam a curva `travel` (motion.ts): pico de velocidade no corte, ~3% de sobra e parada exata.
 */
export const fastTransitions: Record<string, TransitionDef> = {
  fastPhone: {
    sfx: 'whoosh-giro',
    defaultDuration: 0.8,
    description:
      'A cena vira a tela de um celular, o aparelho gira em 3D mostrando as costas e a próxima cena avança até encher a tela. A mais marcante das rápidas: uma vez por vídeo, na virada ou ao falar de app, tela e celular.',
    schema: z.object({
      turn: z.enum(['deitar', 'lado']).default('deitar').describe('Deitando: o aparelho tomba e a câmera gira junto até a cena nova ficar em pé. De lado: gira em pé'),
      color: z.enum(['primary', 'accent', 'surface']).default('primary'),
    }),
    Scenes: Phone,
  },
  fastWhip: {
    sfx: 'whoosh',
    defaultDuration: 0.45,
    description:
      'Chicote de verdade: a câmera dispara da cena atual para a próxima com rastro na direção do movimento, passa um pouco e assenta. A mais versátil, para manter o ritmo entre frases.',
    schema: z.object({ direction: anyWay }),
    Scenes: Whip,
  },
  fastCube: {
    sfx: 'swish-duplo',
    defaultDuration: 0.55,
    description: 'As duas cenas são faces de um cubo que gira, com luz e sombra correndo nas faces. Próximo item, próxima etapa, trocar de categoria.',
    schema: z.object({ direction: anyWay }),
    Scenes: Cube,
  },
  fastFlip: {
    sfx: 'whoosh-giro',
    defaultDuration: 0.6,
    description: 'Placa grossa que vira e tem a próxima cena no verso. Antes e depois, problema e solução, dois lados da mesma ideia.',
    schema: z.object({ axis: z.enum(['x', 'y']).default('x') }),
    Scenes: Flip,
  },
  fastDive: {
    sfx: 'whoosh-grave',
    defaultDuration: 0.6,
    description: 'A câmera mergulha num ponto da cena e atravessa: a próxima nasce lá dentro e vem até a tela cheia. Entrar no assunto, mostrar como funciona por dentro.',
    schema: z.object({
      focusX: z.number().min(0).max(1).default(0.5).describe('Ponto do mergulho, 0 a 1 (horizontal)'),
      focusY: z.number().min(0).max(1).default(0.45).describe('Ponto do mergulho, 0 a 1 (vertical)'),
    }),
    Scenes: Dive,
  },
  fastRoll: {
    sfx: 'whoosh-giro',
    defaultDuration: 0.5,
    description: 'A câmera rola 90 graus com rastro em arco e a próxima cena já chega no mesmo giro. Virada brusca de assunto, clima de clipe.',
    schema: z.object({ direction: z.enum(['left', 'right']).default('right') }),
    Scenes: Roll,
  },
  fastDoor: {
    sfx: 'thud',
    defaultDuration: 0.6,
    description: 'A cena se parte ao meio e abre como porta, com luz na fresta, e a câmera entra na próxima. Revelação, abertura de capítulo, "olha o resultado".',
    schema: z.object({}),
    Scenes: Door,
  },
  fastStack: {
    sfx: 'swish-duplo',
    defaultDuration: 0.6,
    description: 'A cena recua como carta e a próxima cai por cima, com duas cartas na cor da marca no caminho. Listas, exemplos em sequência, "e tem mais".',
    schema: z.object({ direction: upDown }),
    Scenes: Stack,
  },
  fastJelly: {
    sfx: 'elastico',
    defaultDuration: 0.65,
    description: 'A próxima cena sobe como gelatina: a borda incha, empurra a antiga e quica ao parar. Tom leve e divertido, dica, novidade boa.',
    schema: z.object({ direction: upDown }),
    Scenes: Jelly,
  },
  fastSwirl: {
    sfx: 'whoosh-giro',
    defaultDuration: 0.6,
    description: 'Redemoinho: a cena é torcida para o meio e a próxima desenrola da mesma torção. Quebra de padrão, "calma!", confusão que vira solução.',
    schema: z.object({
      turns: z.number().min(0.3).max(1.5).default(0.8).describe('Voltas da torção no centro'),
      direction: z.enum(['left', 'right']).default('right'),
    }),
    Scenes: Swirl,
  },
};
