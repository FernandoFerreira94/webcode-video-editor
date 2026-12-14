/**
 * Nomes em português dos campos da biblioteca, para o painel de ajustes.
 * As chaves do project.json continuam as mesmas. Campo novo sem nome aqui quebra tests/labels.test.ts.
 */
const FIELDS: Record<string, string> = {
  text: 'Texto',
  position: 'Posição',
  color: 'Cor',
  size: 'Tamanho',
  rotate: 'Inclinação (graus)',
  shake: 'Tremer ao entrar',
  lead: 'Texto antes do destaque',
  accent: 'Texto em destaque',
  accentColor: 'Cor do destaque',
  label: 'Legenda',
  placeholder: 'Texto da caixa vazia',
  charsPerSecond: 'Letras por segundo',
  from: 'Começa em',
  to: 'Vai até',
  prefix: 'Antes do número',
  suffix: 'Depois do número',
  decimals: 'Casas decimais',
  countSeconds: 'Tempo contando (s)',
  title: 'Título',
  bars: 'Barras',
  value: 'Valor',
  highlight: 'Destacar',
  unit: 'Unidade',
  shape: 'Desenho',
  x: 'Posição horizontal (0 a 1)',
  y: 'Posição vertical (0 a 1)',
  strokeWidth: 'Espessura do traço',
  drawSeconds: 'Tempo desenhando (s)',
  icon: 'Ícone',
  ring: 'Anel ao entrar',
  items: 'Itens',
  variant: 'Marcador',
  stagger: 'Intervalo entre itens (s)',
  src: 'Arquivo da imagem',
  caption: 'Legenda',
  style: 'Formato',
  kenBurns: 'Zoom lento',
  direction: 'Direção',
  amount: 'Força do zoom',
  intensity: 'Intensidade',
  zoom: 'Zoom (1 = normal)',
  focusX: 'Foco horizontal (0 a 1)',
  focusY: 'Foco vertical (0 a 1)',
  degrees: 'Inclinação (graus)',
};

const OPTIONS: Record<string, string> = {
  top: 'Topo',
  center: 'Centro',
  bottom: 'Base',
  primary: 'Principal',
  accent: 'Destaque',
  text: 'Cor do texto',
  underline: 'Sublinhado',
  circle: 'Círculo',
  arrow: 'Seta',
  check: 'Certo',
  cross: 'X',
  error: 'Erro',
  number: 'Número',
  card: 'Cartão',
  fullscreen: 'Tela cheia',
  phone: 'Celular',
  left: 'Esquerda',
  right: 'Direita',
};

/** Textos de ajuda que no schema falam com o Claude (nome de campo, pasta) e aqui falam com quem edita. */
const HINTS: Record<string, string> = {
  bars: 'Destacar pinta a barra com a cor principal',
  src: 'Para trocar, envie a imagem na aba de mídia ou cole um endereço da internet',
};

export const fieldLabel = (key: string) => FIELDS[key] ?? key;
export const optionLabel = (option: string) => OPTIONS[option] ?? option;
export const fieldHint = (key: string, description?: string) => HINTS[key] ?? description;
