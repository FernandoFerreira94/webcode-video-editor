import type React from 'react';
import type { StyleTokens } from '../core/tokens';
import type { FontId } from './fonts';

/** Cor do guia de estilo (muda junto com o vídeo) ou um hex fixo. */
export type Paint = keyof StyleTokens['colors'] | `#${string}`;

/**
 * Receita visual de um texto. É a mesma para o texto solto e para a legenda, então os dois
 * nunca ficam com caras diferentes. Medidas em "em": acompanham o tamanho da letra.
 */
export type TextStyle = {
  label: string;
  description: string;
  font: FontId;
  weight: number;
  size: number; // px em 1080 de largura
  lineHeight?: number;
  tracking?: number;
  upper?: boolean;
  color: Paint;
  /** Como a palavra em destaque (*assim*) se diferencia. */
  emphasis: { color?: Paint; font?: FontId; weight?: number; scale?: number; marker?: Paint };
  /** Contorno por fora da letra. */
  outline?: { width: number; color: Paint };
  /** Sombras prontas; recebem o resolvedor de cor. */
  shadow?: (c: (p: Paint) => string) => string;
  /** Degradê na letra, de cima para baixo. */
  gradient?: [Paint, Paint];
  /** Fundo atrás de cada linha. */
  box?: { color: Paint; opacity?: number; radius: number; padX: number; padY: number };
};

const soft = () => '0 0.04em 0.10em rgba(0,0,0,.45), 0 0.10em 0.45em rgba(0,0,0,.45)';

/**
 * Contorno feito de sombras em círculo. O contorno nativo do navegador (text-stroke) deixa pontas
 * nos cantos das letras; a sombra em anel sai sempre arredondada.
 */
export const ring = (width: number, color: string, dx = 0, dy = 0, steps = 28) =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return `${(Math.cos(a) * width + dx).toFixed(3)}em ${(Math.sin(a) * width + dy).toFixed(3)}em 0 ${color}`;
  }).join(', ');

/** Bloco sólido: empilha sombras duras na diagonal para dar espessura à letra. */
const extrude = (color: string, depth = 8, step = 0.014) =>
  Array.from({ length: depth }, (_, i) => `${(i + 1) * step}em ${(i + 1) * step}em 0 ${color}`).join(', ');

export const textStyles = {
  limpo: {
    label: 'Limpo',
    description: 'Letra forte e discreta, sombra suave. Serve para quase tudo.',
    font: 'montserrat',
    weight: 700,
    size: 84,
    tracking: -0.02,
    color: 'text',
    emphasis: { color: 'accent', weight: 900 },
    shadow: soft,
  },
  puro: {
    label: 'Puro',
    description: 'Letra limpa e justa, sem sombra nem contorno. Só sobre fundo liso, claro ou escuro (estilo de vidro).',
    font: 'inter',
    weight: 700,
    size: 120,
    lineHeight: 1.08,
    tracking: -0.045,
    color: 'text',
    emphasis: { color: 'primary' },
  },
  contorno: {
    label: 'Contorno',
    description: 'Maiúsculas com contorno preto grosso, o clássico dos Reels. Lê bem sobre qualquer imagem.',
    font: 'montserrat',
    weight: 900,
    size: 92,
    tracking: -0.01,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    outline: { width: 0.13, color: '#000000' },
    // O mesmo anel, deslocado para baixo: dá o degrau de sombra dura sob o contorno.
    shadow: () => ring(0.13, '#000', 0, 0.09),
  },
  impacto: {
    label: 'Impacto',
    description: 'Letra alta e estreita, enorme. Para uma a três palavras.',
    font: 'league',
    weight: 400,
    size: 230,
    lineHeight: 0.9,
    upper: true,
    color: 'text',
    emphasis: { color: 'primary' },
    shadow: () => '0 0.03em 0.16em rgba(0,0,0,.5)',
  },
  caixa: {
    label: 'Caixa',
    description: 'Cada linha numa etiqueta da cor da marca. Bom para rótulos e chamadas.',
    font: 'poppins',
    weight: 800,
    size: 72,
    lineHeight: 1.1,
    tracking: -0.02,
    color: '#FFFFFF',
    emphasis: { color: '#190903' },
    box: { color: 'primary', radius: 0.24, padX: 0.36, padY: 0.16 },
  },
  marcador: {
    label: 'Marca-texto',
    description: 'A palavra em destaque ganha um traço de marca-texto por trás.',
    font: 'inter',
    weight: 900,
    size: 88,
    tracking: -0.035,
    color: 'text',
    emphasis: { color: '#15120A', marker: 'accent' },
    shadow: soft,
  },
  editorial: {
    label: 'Editorial',
    description: 'Texto reto com o destaque em itálico serifado grande. Para a ideia central.',
    font: 'inter',
    weight: 700,
    size: 78,
    lineHeight: 1.08,
    tracking: -0.03,
    color: 'text',
    emphasis: { color: 'text', font: 'instrument', weight: 400, scale: 1.45 },
    shadow: soft,
  },
  elegante: {
    label: 'Elegante',
    description: 'Serifada itálica e pesada. Para frases de efeito e depoimentos.',
    font: 'playfair',
    weight: 900,
    size: 96,
    lineHeight: 1.04,
    tracking: -0.02,
    color: 'text',
    emphasis: { color: 'accent' },
    shadow: soft,
  },
  cartaz: {
    label: 'Cartaz 3D',
    description: 'Letra de bloco com espessura na cor da marca. Para números, ofertas e resultados.',
    font: 'archivo',
    weight: 400,
    size: 124,
    lineHeight: 0.98,
    tracking: -0.03,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: (c) => `${extrude(c('primary'))}, 0.16em 0.2em 0.22em rgba(0,0,0,.5)`,
  },
  degrade: {
    label: 'Degradê',
    description: 'Letra com degradê da cor da marca. Para títulos de abertura.',
    font: 'montserrat',
    weight: 900,
    size: 116,
    lineHeight: 1,
    tracking: -0.04,
    color: 'accent',
    gradient: ['accent', 'primary'],
    emphasis: { color: 'text' },
  },
  neon: {
    label: 'Neon',
    description: 'Brilho de letreiro em volta da letra. Fica melhor sobre cena escura.',
    font: 'poppins',
    weight: 600,
    size: 96,
    tracking: -0.01,
    color: '#FFFFFF',
    emphasis: { color: '#FFFFFF' },
    shadow: (c) => `0 0 0.05em #fff, 0 0 0.16em ${c('primary')}, 0 0 0.38em ${c('primary')}, 0 0 0.8em ${c('primary')}`,
  },
  manuscrito: {
    label: 'À mão',
    description: 'Letra de caderno. Para comentários, bastidores e humor.',
    font: 'caveat',
    weight: 700,
    size: 128,
    lineHeight: 0.95,
    color: 'text',
    emphasis: { color: 'accent' },
    shadow: soft,
  },
  codigo: {
    label: 'Código',
    description: 'Letra de terminal numa placa escura. Para comandos, termos técnicos e nomes de arquivo.',
    font: 'mono',
    weight: 700,
    size: 58,
    lineHeight: 1.2,
    tracking: -0.03,
    color: '#E8E8EE',
    emphasis: { color: 'accent' },
    box: { color: '#0E0E14', opacity: 0.92, radius: 0.28, padX: 0.5, padY: 0.28 },
  },
  manchete: {
    label: 'Manchete',
    description: 'Maiúsculas altas e limpas, de capa de jornal. Para títulos de uma ou duas linhas.',
    font: 'bebas',
    weight: 400,
    size: 190,
    lineHeight: 0.92,
    tracking: 0.01,
    upper: true,
    color: 'text',
    emphasis: { color: 'primary' },
    shadow: soft,
  },
  pesado: {
    label: 'Pesado',
    description: 'Letra muito grossa com sombra dura na cor da marca. Para afirmações fortes.',
    font: 'anton',
    weight: 400,
    size: 150,
    lineHeight: 1,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: (c) => `0.055em 0.055em 0 ${c('primary')}, 0.11em 0.14em 0.2em rgba(0,0,0,.5)`,
  },
  urgente: {
    label: 'Urgente',
    description: 'Tarja vermelha de plantão de notícia. Para alerta, novidade e "última hora".',
    font: 'oswald',
    weight: 700,
    size: 84,
    lineHeight: 1.1,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: '#FFE14D' },
    box: { color: '#D7182A', radius: 0.06, padX: 0.34, padY: 0.12 },
  },
  quadrinhos: {
    label: 'Quadrinhos',
    description: 'Amarelo com contorno preto, de onomatopeia de gibi. Para humor e reação.',
    font: 'bangers',
    weight: 400,
    size: 160,
    lineHeight: 0.98,
    tracking: 0.02,
    upper: true,
    color: '#FFE14D',
    emphasis: { color: '#FF4D4D' },
    outline: { width: 0.085, color: '#000000' },
    shadow: () => ring(0.085, '#000', 0.07, 0.09),
  },
  retro: {
    label: 'Cursiva retrô',
    description: 'Cursiva gorda com sombra deslocada. Para clima leve, verão e lifestyle.',
    font: 'pacifico',
    weight: 400,
    size: 112,
    lineHeight: 1.15,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: (c) => `0.04em 0.05em 0 ${c('primary')}, 0.09em 0.12em 0.18em rgba(0,0,0,.45)`,
  },
  letreiro: {
    label: 'Letreiro',
    description: 'Letra de fachada de lanchonete, com espessura marrom. Para comida, promoção e nostalgia.',
    font: 'lobster',
    weight: 400,
    size: 126,
    lineHeight: 1.05,
    color: '#FFF5E1',
    emphasis: { color: 'accent' },
    outline: { width: 0.05, color: '#3A1408' },
    shadow: () => extrude('#3A1408', 7, 0.016),
  },
  tech: {
    label: 'Tech',
    description: 'Geométrica de startup, apertada. Para produto, IA e software.',
    font: 'grotesk',
    weight: 700,
    size: 88,
    lineHeight: 1.04,
    tracking: -0.045,
    color: 'text',
    emphasis: { color: 'primary' },
    shadow: soft,
  },
  classico: {
    label: 'Clássico',
    description: 'Serifada reta de livro. Para citação, história e tom sério.',
    font: 'dmserif',
    weight: 400,
    size: 102,
    lineHeight: 1.06,
    tracking: -0.01,
    color: 'text',
    emphasis: { color: 'accent' },
    shadow: soft,
  },
  anos70: {
    label: 'Anos 70',
    description: 'Letra redonda com faixas coloridas empilhadas. Para abertura divertida.',
    font: 'righteous',
    weight: 400,
    size: 116,
    lineHeight: 1.05,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: (c) =>
      `0.035em 0.035em 0 ${c('accent')}, 0.07em 0.07em 0 ${c('primary')}, 0.105em 0.105em 0 #7A1FA2, 0.16em 0.2em 0.2em rgba(0,0,0,.5)`,
  },
  pixel: {
    label: 'Videogame',
    description: 'Letra de fliperama, em blocos. Para placar, fase, "game over" e humor nerd.',
    font: 'pixel',
    weight: 400,
    size: 54,
    lineHeight: 1.5,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: '#7CFF6B' },
    shadow: () => '0.125em 0.125em 0 #000',
  },
  adesivo: {
    label: 'Adesivo',
    description: 'Letra redonda na cor da marca com borda branca grossa, como figurinha.',
    font: 'fredoka',
    weight: 700,
    size: 118,
    lineHeight: 1.08,
    color: 'primary',
    emphasis: { color: '#15120A' },
    outline: { width: 0.11, color: '#FFFFFF' },
    shadow: () => ring(0.11, '#1B1B22', 0.03, 0.1),
  },
  revista: {
    label: 'Revista',
    description: 'Serifada gorda de capa de revista. Para moda, luxo e títulos de editorial.',
    font: 'abril',
    weight: 400,
    size: 118,
    lineHeight: 1,
    tracking: -0.02,
    color: 'text',
    emphasis: { color: 'primary' },
    shadow: soft,
  },
  largo: {
    label: 'Largo',
    description: 'Maiúsculas largas e pesadas. Para marca, lançamento e uma palavra só.',
    font: 'unbounded',
    weight: 900,
    size: 76,
    lineHeight: 1.08,
    tracking: -0.03,
    upper: true,
    color: 'text',
    emphasis: { color: 'accent' },
    shadow: soft,
  },
  caligrafia: {
    label: 'Caligrafia',
    description: 'Cursiva fina de convite. Para assinatura, carinho e fechamento.',
    font: 'dancing',
    weight: 700,
    size: 132,
    lineHeight: 1,
    color: 'text',
    emphasis: { color: 'accent' },
    shadow: soft,
  },
  futurista: {
    label: 'Futurista',
    description: 'Letra de ficção científica com brilho. Para IA, robôs e tecnologia.',
    font: 'orbitron',
    weight: 900,
    size: 80,
    lineHeight: 1.12,
    tracking: 0.04,
    upper: true,
    color: '#FFFFFF',
    gradient: ['#FFFFFF', 'primary'],
    emphasis: { color: '#FFFFFF' },
    shadow: (c) => `0 0 0.22em ${c('primary')}, 0 0 0.6em ${c('primary')}`,
  },
  placar: {
    label: 'Placar',
    description: 'Serifa quadrada de placar esportivo, com espessura. Para números e resultados.',
    font: 'slab',
    weight: 400,
    size: 118,
    lineHeight: 1,
    upper: true,
    color: 'accent',
    emphasis: { color: '#FFFFFF' },
    shadow: () => `${extrude('#000', 7, 0.014)}, 0.14em 0.18em 0.2em rgba(0,0,0,.5)`,
  },
  tarja: {
    label: 'Tarja de TV',
    description: 'Faixa preta translúcida com letra branca. Para legenda sóbria e crédito.',
    font: 'inter',
    weight: 700,
    size: 62,
    lineHeight: 1.12,
    tracking: -0.01,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    box: { color: '#000000', opacity: 0.72, radius: 0.1, padX: 0.4, padY: 0.18 },
  },
  etiqueta: {
    label: 'Etiqueta branca',
    description: 'Fundo branco com letra escura, o rótulo clássico dos stories.',
    font: 'poppins',
    weight: 800,
    size: 70,
    lineHeight: 1.1,
    tracking: -0.02,
    color: '#111114',
    emphasis: { color: 'primary' },
    box: { color: '#FFFFFF', radius: 0.2, padX: 0.36, padY: 0.16 },
  },
  glitch: {
    label: 'Glitch',
    description: 'Letra com as cores separadas, de sinal com defeito. Para erro, hack e suspense.',
    font: 'anton',
    weight: 400,
    size: 146,
    lineHeight: 1,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: () => '-0.045em 0 0 #00E5FF, 0.045em 0 0 #FF2D6F',
  },
  sombraLonga: {
    label: 'Sombra longa',
    description: 'Letra chapada com sombra comprida na diagonal, de pôster moderno.',
    font: 'archivo',
    weight: 400,
    size: 112,
    lineHeight: 1,
    tracking: -0.02,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    shadow: (c) => extrude(c('primary'), 34, 0.012),
  },
  ouro: {
    label: 'Ouro',
    description: 'Degradê dourado com contorno escuro. Para prêmio, conquista e dinheiro.',
    font: 'anton',
    weight: 400,
    size: 150,
    lineHeight: 1,
    upper: true,
    color: '#FFD75A',
    gradient: ['#FFF3B0', '#D9920A'],
    emphasis: { color: '#FFFFFF' },
    outline: { width: 0.06, color: '#3B2300' },
    shadow: () => ring(0.06, '#3B2300', 0.03, 0.08),
  },
  fogo: {
    label: 'Fogo',
    description: 'Degradê do amarelo ao vermelho com brilho de brasa. Para urgência e "em alta".',
    font: 'bebas',
    weight: 400,
    size: 190,
    lineHeight: 0.92,
    upper: true,
    color: '#FFB020',
    gradient: ['#FFE14D', '#FF3B1F'],
    emphasis: { color: '#FFFFFF' },
    shadow: () => '0 0 0.16em #FF6A00, 0 0 0.5em #FF2A00',
  },
  duplo: {
    label: 'Contorno duplo',
    description: 'Contorno preto com uma segunda borda deslocada na cor da marca.',
    font: 'montserrat',
    weight: 900,
    size: 92,
    tracking: -0.01,
    upper: true,
    color: '#FFFFFF',
    emphasis: { color: 'accent' },
    outline: { width: 0.09, color: '#000000' },
    shadow: (c) => ring(0.09, c('primary'), 0.1, 0.1),
  },
  discreto: {
    label: 'Discreto',
    description: 'Letra fina e pequena, sem chamar atenção. Para observação, fonte e rodapé.',
    font: 'inter',
    weight: 500,
    size: 58,
    lineHeight: 1.2,
    color: 'text',
    emphasis: { color: 'text', weight: 900 },
    shadow: soft,
  },
} satisfies Record<string, TextStyle>;

export type TextStyleId = keyof typeof textStyles;
export const textStyleIds = Object.keys(textStyles) as [TextStyleId, ...TextStyleId[]];

export const resolvePaint = (tokens: StyleTokens, p: Paint): string =>
  p.startsWith('#') ? p : tokens.colors[p as keyof StyleTokens['colors']];

/** Hex #RRGGBB + opacidade. */
export const withAlpha = (hex: string, a: number) =>
  a >= 1 ? hex : `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

export type Css = React.CSSProperties;
