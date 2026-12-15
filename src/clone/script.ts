/** Roteiro do clone: divisão em frases, card sugerido para cada uma e tempo estimado da fala. Só texto, sem rede. */
import type { Word } from '../project/schema';

export const CARDS = ['nenhum', 'visor', 'etapa', 'comparativo', 'identidade', 'pedido', 'botao'] as const;
export type Card = (typeof CARDS)[number];

/** Fim de frase quebra sempre; vírgula só quebra depois de 3 palavras, para "Assim," não virar uma frase sozinha. */
export const chunkWords = <T>(items: T[], textOf: (item: T) => string): T[][] => {
  const out: T[][] = [];
  let cur: T[] = [];
  for (const item of items) {
    cur.push(item);
    if (/[.!?;:…]["”)]*$/.test(textOf(item)) || (/,$/.test(textOf(item)) && cur.length >= 3)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
};

const tokens = (text: string) => text.split(/\s+/).filter(Boolean);

/** Como a voz deve ler. Só vai para o texto enviado à voz: legenda e tela ficam com a grafia certa. */
const SPOKEN: Record<string, string> = {
  bubbly: 'Bâbli',
  claude: 'Clôd',
  'claude.md': 'Clôd ponto MD',
  skill: 'squíl',
  skills: 'squíls',
  hook: 'ruk',
  hooks: 'ruks',
};

/** Troca a palavra e mantém a pontuação em volta dela. */
const spokenToken = (token: string) => {
  const [, before, core, after] = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u)!;
  const key = core.toLowerCase();
  return Object.hasOwn(SPOKEN, key) ? before + SPOKEN[key] + after : token;
};

export const toSpoken = (script: string) => tokens(script).map(spokenToken).join(' ');

/** Devolve a grafia do roteiro às palavras que a voz falou, com os tempos da voz. */
export const restoreSpelling = (script: string, heard: Word[]): Word[] => {
  let i = 0;
  const words = tokens(script).map((text) => {
    const part = heard.slice(i, (i += tokens(spokenToken(text)).length));
    return { text, start: part[0]?.start ?? NaN, end: part[part.length - 1]?.end ?? NaN };
  });
  if (i !== heard.length || words.some((w) => !Number.isFinite(w.start) || !Number.isFinite(w.end))) {
    throw new Error('Os tempos da voz não batem com o roteiro');
  }
  return words;
};

export const splitScript = (script: string): string[] => chunkWords(tokens(script), (w) => w).map((p) => p.join(' '));

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Card que combina com a frase. Comparativo nunca é sugerido: os números precisam vir de quem sabe de onde saíram. */
export const suggestCard = (phrase: string, index: number): Card => {
  const t = plain(phrase);
  if (/\b(cli(c|qu)\w*|saiba mais|link|coment\w*|me chama|toque|toca aqui)\b/.test(t)) return 'botao';
  if (/(nao precisa|\bnem d[eoa]\b|\bmuito menos\b|\bchega de\b|^sem )/.test(t)) return 'etapa';
  if (/(\bclone\b|eu sou [oa] )/.test(t)) return 'identidade';
  if (/(inteligencia artificial|\bia\b|no automatico|automatic|sozinho)/.test(t)) return 'pedido';
  return index === 0 ? 'visor' : 'nenhum';
};

const PAUSE = { strong: 0.4, weak: 0.18 };

/** Tempos aproximados para o ensaio, antes de existir voz: cerca de 2,6 palavras por segundo, como no anúncio de referência. */
export const estimateWords = (script: string): Word[] => {
  let t = 0.15;
  return tokens(script).map((text) => {
    const start = t;
    const end = start + 0.14 + plain(text).replace(/\W/g, '').length * 0.042;
    t = end + (/[.!?;:…]$/.test(text) ? PAUSE.strong : /,$/.test(text) ? PAUSE.weak : 0.03);
    const r = (n: number) => Math.round(n * 1000) / 1000;
    return { text, start: r(start), end: r(end) };
  });
};

export const estimateSeconds = (script: string) => {
  const words = estimateWords(script);
  return words.length ? words[words.length - 1].end + 0.5 : 0;
};
