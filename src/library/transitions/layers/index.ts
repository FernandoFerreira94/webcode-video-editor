import type { TransitionDef } from '../index';
import { ExplodeLayers, explodeSchema } from './ExplodeLayers';
import { blocksSchema, ElasticStrands, elasticSchema, GenieSuck, genieSchema, PixelSmear, smearSchema, SpaceBlocks, Spaghetti, spaghettiSchema } from './scenes';

/** Transições que desmontam a tela: em fios, em camadas ou em blocos. Pedem mais tempo que um corte comum. */
export const layerTransitions: Record<string, TransitionDef> = {
  spaghetti: {
    sfx: 'whoosh-longo',
    defaultDuration: 1.4,
    description:
      'Espaguetificação: a tela inteira vira fios, enrola e cai num buraco negro; a próxima sai do mesmo ponto e se remonta. A virada do vídeo, "tudo mudou". Uma vez por vídeo.',
    schema: spaghettiSchema,
    Scenes: Spaghetti,
  },
  explodeLayers: {
    sfx: 'whoosh-grave',
    defaultDuration: 1.7,
    description:
      'A tela se separa em camadas no espaço (fundo, vídeo, cada elemento), a câmera gira, passa entre elas e encaixa nas camadas da próxima. Para "por dentro", "por trás", ou trocar de capítulo.',
    schema: explodeSchema,
    Scenes: ExplodeLayers,
  },
  elasticStrands: {
    sfx: 'elastico',
    defaultDuration: 1,
    description: 'A tela vira tiras de borracha que esticam, soltam e puxam a próxima cena atrás. Energia e humor; bom entre itens de uma lista.',
    schema: elasticSchema,
    Scenes: ElasticStrands,
  },
  pixelSmear: {
    sfx: 'whoosh',
    defaultDuration: 0.8,
    description: 'Uma varredura cruza a tela e estica os pixels em riscos de cor, que viram a próxima cena. A mais rápida do grupo: tecnologia, velocidade.',
    schema: smearSchema,
    Scenes: PixelSmear,
  },
  genieSuck: {
    sfx: 'whoosh-suave',
    defaultDuration: 1.1,
    description: 'Gênio da lâmpada: a tela afunila como um pano e escorre por um ponto, revelando a próxima atrás. Para guardar, salvar, minimizar ou encerrar um assunto.',
    schema: genieSchema,
    Scenes: GenieSuck,
  },
  spaceBlocks: {
    sfx: 'whoosh-giro',
    defaultDuration: 1.3,
    description: 'A tela quebra em blocos grossos que se espalham no espaço, dão meia volta e encaixam mostrando a próxima cena. Construção, montagem, sistema feito de peças.',
    schema: blocksSchema,
    Scenes: SpaceBlocks,
  },
};
