import { fontFamily, loadFonts } from '../type/fonts';

loadFonts();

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
    fonts: { body: fontFamily('inter'), display: fontFamily('league'), serif: fontFamily('instrument') },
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
    fonts: { body: fontFamily('inter'), display: fontFamily('inter'), serif: fontFamily('instrument') },
    radius: 24,
  },
  /** Estilos das marcas: mesmas cores de brand/colors.ts. */
  bubbly: {
    colors: { bg: '#F8F7FC', surface: '#FFFFFF', primary: '#6D4AFF', accent: '#FF8FB1', text: '#17142B', muted: '#5A5670' },
    fonts: { body: fontFamily('quicksand'), display: fontFamily('nunito'), serif: fontFamily('instrument') },
    radius: 44,
  },
  webcodeNeon: {
    colors: { bg: '#06050E', surface: '#110E22', primary: '#8A2BFF', accent: '#F52BFF', text: '#FFFFFF', muted: '#A7A3C4' },
    fonts: { body: fontFamily('inter'), display: fontFamily('montserrat'), serif: fontFamily('instrument') },
    radius: 30,
  },
  /** Vidro: neutros e uma cor só, para os cartões e a câmera contínua. */
  vidroEscuro: {
    colors: { bg: '#07080D', surface: '#16181F', primary: '#0A84FF', accent: '#64D2FF', text: '#FFFFFF', muted: '#A1A1A6' },
    fonts: { body: fontFamily('inter'), display: fontFamily('inter'), serif: fontFamily('instrument') },
    radius: 44,
  },
  vidroClaro: {
    colors: { bg: '#F2F3F7', surface: '#FFFFFF', primary: '#0071E3', accent: '#5E5CE6', text: '#1D1D1F', muted: '#6E6E73' },
    fonts: { body: fontFamily('inter'), display: fontFamily('inter'), serif: fontFamily('instrument') },
    radius: 44,
  },
  /** Acabamentos dos cartões (glass/materials.tsx): a letra vem do acabamento; aqui ficam as cores. */
  papel: {
    colors: { bg: '#F3ECDF', surface: '#FFFDF8', primary: '#B4431F', accent: '#1F5C4D', text: '#1E1A16', muted: '#6F665B' },
    fonts: { body: fontFamily('inter'), display: fontFamily('dmserif'), serif: fontFamily('instrument') },
    radius: 10,
  },
  neon: {
    colors: { bg: '#04050C', surface: '#0B0D1C', primary: '#7A3CFF', accent: '#22E6FF', text: '#F4F7FF', muted: '#A9B2D8' },
    fonts: { body: fontFamily('inter'), display: fontFamily('mono'), serif: fontFamily('instrument') },
    radius: 18,
  },
  cartaz: {
    colors: { bg: '#FFD400', surface: '#FFFFFF', primary: '#FFD400', accent: '#FF5A1F', text: '#111111', muted: '#4A4A4A' },
    fonts: { body: fontFamily('inter'), display: fontFamily('anton'), serif: fontFamily('instrument') },
    radius: 26,
  },
  argila: {
    colors: { bg: '#F1ECFF', surface: '#FFFFFF', primary: '#6D4AFF', accent: '#FF8FB1', text: '#2A2347', muted: '#6C6488' },
    fonts: { body: fontFamily('quicksand'), display: fontFamily('fredoka'), serif: fontFamily('instrument') },
    radius: 80,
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
    fonts: { body: fontFamily('inter'), display: fontFamily('inter'), serif: fontFamily('instrument') },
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
