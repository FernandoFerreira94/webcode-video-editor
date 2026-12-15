import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadSerif } from '@remotion/google-fonts/InstrumentSerif';
import { loadFont as loadAnton } from '@remotion/google-fonts/Anton';

const inter = loadInter('normal', { weights: ['500', '700', '900'], subsets: ['latin'] });
const serif = loadSerif('italic', { subsets: ['latin'] });
const anton = loadAnton('normal', { subsets: ['latin'] });

/**
 * Guia de estilo (design tokens). Todo componente da biblioteca lê daqui.
 * Para mudar a identidade de um vídeo, troque o preset no project.json (style.preset)
 * ou sobrescreva cores em style.overrides.
 */
export type StyleTokens = {
  colors: {
    bg: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
    muted: string;
  };
  fonts: { body: string; display: string; serif: string };
  radius: number;
};

export const presets: Record<string, StyleTokens> = {
  webcode: {
    colors: {
      bg: '#0B0B0F',
      surface: '#17171F',
      primary: '#FF5A1F',
      accent: '#FFD23F',
      text: '#FFFFFF',
      muted: '#A1A1AA',
    },
    fonts: { body: inter.fontFamily, display: anton.fontFamily, serif: serif.fontFamily },
    radius: 28,
  },
  clean: {
    colors: {
      bg: '#F4F1EA',
      surface: '#FFFFFF',
      primary: '#111111',
      accent: '#FF5A1F',
      text: '#111111',
      muted: '#6B6B6B',
    },
    fonts: { body: inter.fontFamily, display: inter.fontFamily, serif: serif.fontFamily },
    radius: 24,
  },
  anuncio: {
    colors: {
      bg: '#08090B',
      surface: '#14181B',
      primary: '#B9FF2C',
      accent: '#B9FF2C',
      text: '#FFFFFF',
      muted: '#9AA1A9',
    },
    fonts: { body: inter.fontFamily, display: inter.fontFamily, serif: serif.fontFamily },
    radius: 30,
  },
};

export const resolveTokens = (
  preset: string = 'webcode',
  overrides?: Partial<StyleTokens['colors']>,
): StyleTokens => {
  const base = presets[preset] ?? presets.webcode;
  return { ...base, colors: { ...base.colors, ...overrides } };
};
