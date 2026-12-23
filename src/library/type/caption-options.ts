/**
 * Como a palavra falada se destaca na legenda:
 * cor = muda de cor; caixa = ganha uma etiqueta colorida atrás; karaoke = as palavras acendem e
 * ficam acesas; surgir = cada palavra só aparece quando é falada; foco = cada palavra
 * nasce do desfoque quando é falada; nenhum = sem destaque.
 * Fica fora do componente para o schema do projeto (usado no servidor) não importar React.
 */
export const captionHighlights = ['cor', 'caixa', 'karaoke', 'surgir', 'foco', 'nenhum'] as const;
export type CaptionHighlight = (typeof captionHighlights)[number];
