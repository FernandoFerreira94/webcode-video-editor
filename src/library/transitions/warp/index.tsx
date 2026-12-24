import React from 'react';
import { AbsoluteFill } from 'remotion';
import { z } from 'zod';
import { smooth } from '../fast/motion';
import { Backdrop } from '../fast/parts';
import type { ScenesProps, TransitionDef } from '../index';
import { FieldWarp, rgb, type FieldUniforms } from './FieldWarp';
import { away, flow, settle } from './motion';
import { SHADERS, type ShaderName } from './shaders';

type Vec4 = [number, number, number, number];
type Way = 'left' | 'right' | 'up' | 'down';
/** Para onde a imagem corre, com y para baixo. */
const WAYS: Record<Way, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const way = (props: any): [number, number] => WAYS[(props.direction ?? 'left') as Way];

type Recipe = {
  shader: ShaderName;
  /** Medidas do shader para este instante. O significado de cada número está no comentário do shader. */
  drive: (p: number, props: any) => { k: number; peak: number; a: Vec4 };
  /** A cena não cobre a tela o tempo todo: precisa de um fundo atrás. */
  studio?: boolean;
  /** A cena de antes fica por cima e sai, revelando a de depois. */
  reveal?: boolean;
};

/** Monta a transição: a cena de antes embaixo e a de depois por cima (ou o contrário, em `reveal`), cada uma deformada pelo mesmo shader. */
const scenes = ({ shader, drive, studio, reveal }: Recipe): React.FC<ScenesProps> =>
  function WarpScenes({ p, props, tokens, width, height, before, after }) {
    if (p <= 0) return <AbsoluteFill>{before}</AbsoluteFill>;
    if (p >= 1) return <AbsoluteFill>{after}</AbsoluteFill>;
    const uniforms: FieldUniforms = { p, ...drive(p, props), colorA: rgb(tokens.colors.primary), colorB: rgb(tokens.colors.accent) };
    const common = { name: shader, body: SHADERS[shader], uniforms, width, height };
    return (
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        {studio ? <Backdrop tokens={tokens} /> : null}
        {(reveal ? ([1, 0] as const) : ([0, 1] as const)).map((side) => (
          <FieldWarp key={side} {...common} side={side}>{side ? after : before}</FieldWarp>
        ))}
      </AbsoluteFill>
    );
  };

const bump = (p: number) => away(p, 0.4, 0.45);
const direction = (first: Way) => z.enum(['left', 'right', 'up', 'down']).default(first).describe('Para onde a imagem corre');
const sideways = z.enum(['left', 'right']).default('left');
const strength = z.number().min(0.3).max(1.6).default(1).describe('Força do efeito (1 = normal)');
const glass = z.number().min(0.4).max(2).default(1).describe('Largura da borda de vidro (1 = normal)');
const place = {
  x: z.number().min(0).max(1).default(0.5).describe('Onde nasce, na horizontal (0 a 1)'),
};

/** Vidro líquido: a próxima cena chega dentro de um vidro que entorta o que está em volta. */
export const liquidTransitions: Record<string, TransitionDef> = {
  liquidDrop: {
    sfx: 'gota',
    defaultDuration: 1,
    description:
      'Gota de vidro que cai num ponto e cresce até virar a próxima cena, entortando a borda e empurrando o que está em volta. Ponha x e y no botão, no dedo ou no produto. A mais versátil das líquidas.',
    schema: z.object({ ...place, y: z.number().min(0).max(1).default(0.5).describe('Onde nasce, na vertical (0 a 1)'), wobble: z.number().min(0).max(2).default(1).describe('Quanto a borda treme (0 = círculo perfeito)'), glass }),
    Scenes: scenes({ shader: 'DROP', drive: (p, o) => ({ k: flow(p, 2.1), peak: bump(p), a: [o.x, o.y, o.wobble, o.glass] }) }),
  },
  liquidWave: {
    sfx: 'whoosh-suave',
    defaultDuration: 1,
    description: 'Onda de vidro que varre a tela e deixa a próxima cena atrás dela. Fluida e elegante: troca de assunto em vídeo calmo, produto, antes e depois.',
    schema: z.object({ direction: direction('left'), strength, glass }),
    Scenes: scenes({ shader: 'WAVE', drive: (p, o) => ({ k: flow(p, 2), peak: bump(p), a: [...way(o), o.strength, o.glass] }) }),
  },
  liquidMelt: {
    sfx: 'whoosh-grave',
    defaultDuration: 1.2,
    description: 'A próxima cena escorre de cima em dedos de vidro, como tinta derretendo. Use em "o problema derreteu", calor, exagero ou virada de humor.',
    schema: z.object({ drips: z.number().min(3).max(14).default(6).describe('Quantos dedos escorrem'), strength, glass }),
    Scenes: scenes({ shader: 'MELT', drive: (p, o) => ({ k: flow(p, 1.9), peak: bump(p), a: [Math.round(o.drips), 0, o.strength, o.glass] }) }),
  },
  liquidMerge: {
    sfx: 'bolha',
    defaultDuration: 1.2,
    description: 'Gotas nascem espalhadas com a próxima cena dentro, se tocam e viram uma só. Para "tudo num lugar só", juntar ferramentas, integração, equipe.',
    schema: z.object({ drops: z.number().min(3).max(12).default(7).describe('Quantas gotas nascem'), strength, glass }),
    Scenes: scenes({ shader: 'MERGE', drive: (p, o) => ({ k: flow(p, 2), peak: bump(p), a: [Math.round(o.drops), 0, o.strength, o.glass] }) }),
  },
  liquidPill: {
    sfx: 'swish',
    defaultDuration: 0.9,
    description: 'Uma pílula de vidro aparece e abre até virar a próxima tela, como a ilha do iPhone. Para aviso que vira tela, app abrindo, "olha isso aqui".',
    schema: z.object({ ...place, y: z.number().min(0).max(1).default(0.09).describe('Altura da pílula (0 = topo)'), strength, glass }),
    Scenes: scenes({ shader: 'ISLAND', drive: (p, o) => ({ k: flow(p), peak: bump(p), a: [o.x, o.y, o.strength, o.glass] }) }),
  },
  liquidRibs: {
    sfx: 'swish-duplo',
    defaultDuration: 0.9,
    description: 'Vidro canelado: colunas de vidro espremem a imagem e a próxima cena entra coluna por coluna. Moderna e limpa: design, marca, vitrine, entre itens de uma lista.',
    schema: z.object({ direction: sideways, ribs: z.number().min(4).max(24).default(10).describe('Quantas colunas de vidro'), strength }),
    Scenes: scenes({ shader: 'RIBS', drive: (p, o) => ({ k: flow(p), peak: bump(p), a: [Math.round(o.ribs), o.direction === 'right' ? 1 : -1, o.strength, 0] }) }),
  },
};

/** Curva 3D: a tela dobra, enrola ou torce no espaço, com a imagem viva em cima. */
export const bendTransitions: Record<string, TransitionDef> = {
  bendRoll: {
    sfx: 'whoosh',
    defaultDuration: 0.9,
    description: 'As duas cenas ficam coladas num rolo que gira no espaço e volta a ser plano. Próximo item, próxima tela, linha do tempo andando.',
    schema: z.object({ direction: direction('left'), strength }),
    Scenes: scenes({
      shader: 'ROLL',
      studio: true,
      drive: (p, o) => {
        const [x, y] = way(o);
        const out = away(p);
        return { k: settle(smooth(p, 0.04, 0.96) * 0.35 + p * 0.65), peak: out, a: [-x, -y, 2.5 * o.strength * out, 0.1 * out] };
      },
    }),
  },
  bendGlobe: {
    sfx: 'whoosh-giro',
    defaultDuration: 1.3,
    description: 'A tela embrulha numa bola, gira meia volta e desembrulha na próxima cena. A mais marcante das 3D: uma vez por vídeo, na virada, "o mundo mudou", alcance, internet.',
    schema: z.object({ direction: sideways, tilt: z.number().min(-1).max(1).default(0.35).describe('Inclinação do eixo (0 = em pé)') }),
    Scenes: scenes({
      shader: 'GLOBE',
      studio: true,
      drive: (p, o) => {
        const out = away(p, 0.36, 0.38);
        return { k: flow(smooth(p, 0.06, 0.94), 1.5), peak: out, a: [o.direction === 'right' ? -1 : 1, o.tilt, 2.5 * out, 0.02 * out] };
      },
    }),
  },
  bendPage: {
    sfx: 'swish',
    defaultDuration: 1,
    description: 'A cena vira como página de papel, mostrando o verso, e revela a próxima embaixo. História, capítulo novo, passo seguinte, catálogo.',
    schema: z.object({ direction: direction('left'), slant: z.number().min(-1).max(1).default(0.45).describe('Inclinação da dobra (0 = reta)'), curl: z.number().min(0.05).max(0.4).default(0.17).describe('Tamanho do rolinho do papel') }),
    Scenes: scenes({
      shader: 'PAGE',
      reveal: true,
      drive: (p, o) => {
        const [x, y] = way(o);
        // A folha é puxada pela ponta oposta ao sentido em que ela vai.
        const v = [-x + Math.abs(y) * o.slant, -y + Math.abs(x) * o.slant];
        const n = Math.hypot(v[0], v[1]);
        return { k: flow(p, 1.8), peak: bump(p), a: [v[0] / n, v[1] / n, o.curl, 0] };
      },
    }),
  },
  bendCloth: {
    sfx: 'whoosh-suave',
    defaultDuration: 1.1,
    description: 'A tela vira um tecido, ondula e é puxada para fora, revelando a próxima. Inauguração, lançamento, "apresento a vocês", mostrar um produto.',
    schema: z.object({ direction: direction('up'), strength }),
    Scenes: scenes({ shader: 'CLOTH', reveal: true, drive: (p, o) => ({ k: flow(p, 1.9), peak: bump(p), a: [...way(o), o.strength, 0] }) }),
  },
  bendTwist: {
    sfx: 'whoosh-giro',
    defaultDuration: 1.1,
    description: 'A tela é uma fita que torce de uma ponta à outra e mostra a próxima cena no verso. Reviravolta, "só que não", trocar de lado.',
    schema: z.object({ direction: z.enum(['up', 'down']).default('down').describe('Para onde a torção corre'), strength }),
    Scenes: scenes({ shader: 'TWIST', studio: true, drive: (p, o) => ({ k: p, peak: bump(p), a: [o.direction === 'up' ? -1 : 1, 0, 0.55 * Math.min(1.5, o.strength), 0.12 * away(p)] }) }),
  },
  bendPrisms: {
    sfx: 'swish-duplo',
    defaultDuration: 1,
    description: 'Colunas 3D giram uma depois da outra, como painel de rua, e formam a próxima cena. Lista, categorias, antes e depois, placar.',
    schema: z.object({ direction: sideways, cols: z.number().min(3).max(12).default(6).describe('Quantas colunas giram') }),
    Scenes: scenes({ shader: 'PRISMS', studio: true, drive: (p, o) => ({ k: p, peak: bump(p), a: [Math.round(o.cols), o.direction === 'right' ? 1 : -1, 0.36, 0.1 * away(p)] }) }),
  },
};
