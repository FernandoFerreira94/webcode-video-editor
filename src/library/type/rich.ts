export type RichWord = { text: string; em: boolean };

/**
 * Texto com destaque: "*assim*" marca a parte destacada (uma ou mais palavras) e a quebra de
 * linha (ou "|", prático em campos de uma linha só) separa as linhas. Asterisco sem par sai como está.
 */
export const parseRich = (raw: string): RichWord[][] =>
  raw
    .split(/\n|\|/)
    .map((line) =>
      line
        .split(/(\*[^*]+\*)/)
        .flatMap((part) => {
          const em = part.length > 2 && part.startsWith('*') && part.endsWith('*');
          const words = (em ? part.slice(1, -1) : part).split(/(\s+)/);
          return words.map((text) => ({ text, em }));
        })
        // Pedaços colados ("*Pix*.") ficam na mesma palavra visual: só o espaço separa.
        .filter((w) => w.text !== ''),
    )
    .map(trimSpaces)
    .filter((l) => l.length > 0);

const isSpace = (w: RichWord) => /^\s+$/.test(w.text);
const trimSpaces = (l: RichWord[]) => {
  let a = 0;
  let b = l.length;
  while (a < b && isSpace(l[a])) a++;
  while (b > a && isSpace(l[b - 1])) b--;
  return l.slice(a, b);
};

export { isSpace };

/** Junta as palavras vizinhas de um mesmo destaque num pedaço só ("*sem caos*" vira uma pílula, não duas). */
export const mergeEm = (line: RichWord[]): RichWord[] =>
  line.reduce<RichWord[]>((out, w) => {
    const last = out[out.length - 1];
    if (last?.em && w.em) last.text += w.text;
    else out.push({ ...w });
    return out;
  }, []);

/** Maior palavra, em caracteres: é ela que decide se o texto precisa encolher. */
export const longestWord = (lines: RichWord[][]) =>
  Math.max(
    1,
    ...lines.map((l) => {
      let best = 0;
      let run = 0;
      for (const w of l) {
        run = isSpace(w) ? 0 : run + [...w.text].length;
        best = Math.max(best, run);
      }
      return best;
    }),
  );
