import type { OverlayDef } from '../registry';
import { Aurora, auroraSchema } from './Aurora';
import { Blocks, blocksSchema } from './Blocks';
import { Code, codeSchema } from './Code';
import { EditTrack, editTrackSchema } from './EditTrack';
import { Marquee, marqueeSchema } from './Marquee';
import { Orbit, OrbitFront, orbitSchema } from './Orbit';
import { Place, placeSchema } from './Place';
import { Rays, raysSchema } from './Rays';
import { Tunnel, tunnelSchema } from './Tunnel';

const common = { category: 'cenario', scene: true, sfx: 'whoosh', defaultDuration: 3 } as const;

/**
 * Cenários: fundo animado atrás do vídeo. Enquanto dura, o rosto se encaixa num quadro na frente
 * (campo `video`) e volta à tela cheia no fim.
 */
export const scenes: Record<string, OverlayDef> = {
  sceneRays: {
    ...common,
    component: Rays,
    schema: raysSchema,
    description: 'Cenário: raios girando na cor da marca. Use na abertura e em anúncios, com um título em cima.',
    example: {},
  },
  sceneTunnel: {
    ...common,
    component: Tunnel,
    schema: tunnelSchema,
    description: 'Cenário: túnel vindo na direção da tela. Use para apresentar uma ferramenta ou entrar num assunto.',
    example: {},
  },
  sceneCode: {
    ...common,
    component: Code,
    schema: codeSchema,
    description: 'Cenário: paredes de código correndo. Use quando a fala é sobre programação, IA ou automação.',
    example: {},
  },
  sceneOrbit: {
    ...common,
    component: Orbit,
    front: OrbitFront,
    schema: orbitSchema,
    defaultDuration: 4,
    description: 'Cenário: você num círculo com nomes girando em volta. Use quando a fala lista ferramentas, serviços ou partes de um sistema.',
    example: { items: ['Skills', 'Plugins', 'Ferramentas'] },
  },
  sceneBlocks: {
    ...common,
    component: Blocks,
    schema: blocksSchema,
    description: 'Cenário: parede de componentes de interface se mexendo. Use para falar de design, telas e biblioteca de componentes.',
    example: {},
  },
  sceneEditTrack: {
    ...common,
    component: EditTrack,
    schema: editTrackSchema,
    description: 'Cenário: linha do tempo de edição correndo. Use para falar de vídeo, edição e produção.',
    example: {},
  },
  sceneMarquee: {
    ...common,
    component: Marquee,
    schema: marqueeSchema,
    description: 'Cenário: palavras gigantes correndo em sentidos opostos. Use para um refrão ou palavra de ordem; não ponha título por cima.',
    example: { words: ['Sem travar', 'Sem enrolar'] },
  },
  sceneAurora: {
    ...common,
    component: Aurora,
    schema: auroraSchema,
    description: 'Cenário: luzes coloridas correndo, com poeira. O mais calmo; use em trecho sério, história ou fechamento.',
    example: {},
  },
  scenePlace: {
    ...common,
    component: Place,
    schema: placeSchema,
    defaultDuration: 5,
    description: 'Cenário: lugar de verdade no fundo (escritório, café, loft, estúdio), desfocado como lente ou nítido. Troca o fundo da gravação por ele. Use para situar a fala num ambiente profissional.',
    example: { location: 'escritorio' },
  },
};
