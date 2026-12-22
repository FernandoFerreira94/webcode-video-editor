import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';

/**
 * Fontes do projeto, empacotadas em public/fonts: nada vem da internet, então o preview e o MP4
 * saem iguais mesmo sem conexão.
 */
type Face = { file: string; weight: number; style?: 'normal' | 'italic' };
export type FontDef = {
  /** Nome que o Fernando lê no editor. */
  label: string;
  family: string;
  faces: Face[];
  /** Largura média de um caractere em relação ao corpo: usada para encolher texto que não cabe. */
  charWidth: number;
};

export const fonts = {
  inter: {
    label: 'Inter (neutra)',
    family: 'WC Inter',
    charWidth: 0.6,
    faces: [
      { file: 'inter-500-normal.woff2', weight: 500 },
      { file: 'inter-700-normal.woff2', weight: 700 },
      { file: 'inter-900-normal.woff2', weight: 900 },
    ],
  },
  montserrat: {
    label: 'Montserrat (Reels)',
    family: 'WC Montserrat',
    charWidth: 0.68,
    faces: [
      { file: 'montserrat-700-normal.woff2', weight: 700 },
      { file: 'montserrat-900-normal.woff2', weight: 900 },
    ],
  },
  nunito: {
    label: 'Nunito (marca Bubbly)',
    family: 'WC Nunito',
    charWidth: 0.62,
    faces: [{ file: 'nunito-900-normal.woff2', weight: 900 }],
  },
  quicksand: {
    label: 'Quicksand (Bubbly)',
    family: 'WC Quicksand',
    charWidth: 0.6,
    faces: [
      { file: 'quicksand-500-normal.ttf', weight: 500 },
      { file: 'quicksand-700-normal.ttf', weight: 700 },
    ],
  },
  poppins: {
    label: 'Poppins (amigável)',
    family: 'WC Poppins',
    charWidth: 0.63,
    faces: [
      { file: 'poppins-600-normal.woff2', weight: 600 },
      { file: 'poppins-800-normal.woff2', weight: 800 },
    ],
  },
  archivo: {
    label: 'Archivo Black (cartaz)',
    family: 'WC Archivo Black',
    charWidth: 0.66,
    faces: [{ file: 'archivo-black-400-normal.woff2', weight: 400 }],
  },
  league: {
    label: 'League Gothic (alta e estreita)',
    family: 'WC League Gothic',
    charWidth: 0.37,
    faces: [{ file: 'league-gothic-400-normal.woff2', weight: 400 }],
  },
  playfair: {
    label: 'Playfair (elegante)',
    family: 'WC Playfair',
    charWidth: 0.55,
    faces: [{ file: 'playfair-display-900-italic.woff2', weight: 900, style: 'italic' }],
  },
  instrument: {
    label: 'Instrument Serif (editorial)',
    family: 'WC Instrument Serif',
    charWidth: 0.42,
    faces: [{ file: 'instrument-serif-400-italic.ttf', weight: 400, style: 'italic' }],
  },
  caveat: {
    label: 'Caveat (à mão)',
    family: 'WC Caveat',
    charWidth: 0.44,
    faces: [{ file: 'caveat-700-normal.woff2', weight: 700 }],
  },
  mono: {
    label: 'JetBrains Mono (código)',
    family: 'WC Mono',
    charWidth: 0.6,
    faces: [{ file: 'jetbrains-mono-700-normal.woff2', weight: 700 }],
  },
  bebas: {
    label: 'Bebas Neue (manchete)',
    family: 'WC Bebas Neue',
    charWidth: 0.36,
    faces: [{ file: 'bebas-neue-400-normal.woff2', weight: 400 }],
  },
  anton: {
    label: 'Anton (peso máximo)',
    family: 'WC Anton',
    charWidth: 0.44,
    faces: [{ file: 'anton-400-normal.woff2', weight: 400 }],
  },
  oswald: {
    label: 'Oswald (notícia)',
    family: 'WC Oswald',
    charWidth: 0.49,
    faces: [{ file: 'oswald-700-normal.woff2', weight: 700 }],
  },
  bangers: {
    label: 'Bangers (quadrinhos)',
    family: 'WC Bangers',
    charWidth: 0.39,
    faces: [{ file: 'bangers-400-normal.woff2', weight: 400 }],
  },
  pacifico: {
    label: 'Pacifico (cursiva retrô)',
    family: 'WC Pacifico',
    charWidth: 0.5,
    faces: [{ file: 'pacifico-400-normal.woff2', weight: 400 }],
  },
  lobster: {
    label: 'Lobster (letreiro)',
    family: 'WC Lobster',
    charWidth: 0.48,
    faces: [{ file: 'lobster-400-normal.woff2', weight: 400 }],
  },
  grotesk: {
    label: 'Space Grotesk (tech)',
    family: 'WC Space Grotesk',
    charWidth: 0.59,
    faces: [{ file: 'space-grotesk-700-normal.woff2', weight: 700 }],
  },
  dmserif: {
    label: 'DM Serif (clássica)',
    family: 'WC DM Serif Display',
    charWidth: 0.56,
    faces: [{ file: 'dm-serif-display-400-normal.woff2', weight: 400 }],
  },
  righteous: {
    label: 'Righteous (anos 70)',
    family: 'WC Righteous',
    charWidth: 0.58,
    faces: [{ file: 'righteous-400-normal.woff2', weight: 400 }],
  },
  pixel: {
    label: 'Press Start (videogame)',
    family: 'WC Press Start 2P',
    charWidth: 1,
    faces: [{ file: 'press-start-2p-400-normal.woff2', weight: 400 }],
  },
  fredoka: {
    label: 'Fredoka (redonda)',
    family: 'WC Fredoka',
    charWidth: 0.58,
    faces: [{ file: 'fredoka-700-normal.woff2', weight: 700 }],
  },
  abril: {
    label: 'Abril Fatface (revista)',
    family: 'WC Abril Fatface',
    charWidth: 0.61,
    faces: [{ file: 'abril-fatface-400-normal.woff2', weight: 400 }],
  },
  unbounded: {
    label: 'Unbounded (larga)',
    family: 'WC Unbounded',
    charWidth: 0.84,
    faces: [{ file: 'unbounded-900-normal.woff2', weight: 900 }],
  },
  dancing: {
    label: 'Dancing Script (caligrafia)',
    family: 'WC Dancing Script',
    charWidth: 0.45,
    faces: [{ file: 'dancing-script-700-normal.woff2', weight: 700 }],
  },
  orbitron: {
    label: 'Orbitron (futurista)',
    family: 'WC Orbitron',
    charWidth: 0.73,
    faces: [{ file: 'orbitron-900-normal.woff2', weight: 900 }],
  },
  slab: {
    label: 'Alfa Slab (placar)',
    family: 'WC Alfa Slab One',
    charWidth: 0.7,
    faces: [{ file: 'alfa-slab-one-400-normal.woff2', weight: 400 }],
  },
} satisfies Record<string, FontDef>;

export type FontId = keyof typeof fonts;
export const fontIds = Object.keys(fonts) as [FontId, ...FontId[]];
export const fontFamily = (id: FontId) => `'${fonts[id].family}', system-ui, sans-serif`;

let requested = false;
const loading: Promise<unknown>[] = [];
/** Para quem escreve em canvas: ali o texto sai com a fonte que houver na hora e não se corrige sozinho depois. */
export const fontsReady = () => Promise.all(loading);

/** Carrega tudo uma vez. No servidor (MCP, Next) não há documento, então não faz nada. */
export const loadFonts = () => {
  if (requested || typeof document === 'undefined') return;
  requested = true;
  for (const def of Object.values(fonts) as FontDef[]) {
    for (const face of def.faces) {
      const handle = delayRender(`fonte ${face.file}`);
      const done = new FontFace(def.family, `url('${staticFile(`fonts/${face.file}`)}')`, {
        weight: String(face.weight),
        style: face.style ?? 'normal',
      })
        .load()
        .then((loaded) => {
          document.fonts.add(loaded);
          continueRender(handle);
        })
        // Sem a fonte o vídeo sairia com a letra errada: melhor parar com o motivo.
        .catch((err) => cancelRender(new Error(`Fonte ${face.file} não carregou: ${err}`)));
      loading.push(done);
    }
  }
};
