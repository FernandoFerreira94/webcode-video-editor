/**
 * Cores fixas das duas marcas. Fora daqui a biblioteca só usa `useTokens()`; logo e mascote são a exceção,
 * porque não podem mudar de cor quando o Fernando troca o estilo do vídeo.
 */
export const BUBBLY = {
  primary: '#6D4AFF',
  violet: '#8E73FF',
  lilac: '#B9A6FF',
  pink: '#FF8FB1',
  rose: '#E5547F',
  bg: '#F8F7FC',
  soft: '#EDE8FF',
  line: '#E6E2F3',
  ink: '#17142B',
  muted: '#5A5670',
  eye: '#3B22B8',
  night: '#1B1140',
  ok: '#0F7A4D',
  okBg: '#DDF6E9',
} as const;

export const WEBCODE = {
  cyan: '#00A3FF',
  blue: '#2F55FF',
  violet: '#8A2BFF',
  magenta: '#F52BFF',
  bg: '#06050E',
  surface: '#110E22',
  text: '#FFFFFF',
  muted: '#A7A3C4',
} as const;

/** Degradê da logo da WebCode, do azul (embaixo, à esquerda) ao magenta (em cima, à direita). */
export const NEON = `linear-gradient(100deg, ${WEBCODE.cyan}, ${WEBCODE.blue} 28%, ${WEBCODE.violet} 60%, ${WEBCODE.magenta})`;
