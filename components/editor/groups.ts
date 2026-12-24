import type { PreviewKind } from './Preview';

/**
 * Grupos dos cards da biblioteca, na ordem em que aparecem no painel.
 * Marca vem antes do tipo: tudo da Bubbly fica em Bubbly, inclusive cenários e transições.
 * Item novo sem grupo quebra tests/groups.test.ts.
 */
const GROUPS: Record<PreviewKind, Record<string, string[]>> = {
  overlay: {
    Textos: ['text', 'punchTitle', 'serifAccent', 'lowerThird', 'quote'],
    Timers: ['countdown', 'progressBar', 'ring'],
    Números: ['counter', 'barChart', 'versus', 'priceDrop', 'rating', 'listReveal', 'steps'],
    Conversas: ['typeOn', 'speechBubble', 'chatBubbles', 'notification'],
    Imagens: ['imageCard', 'iconPop', 'sticker', 'drawShape', 'layersExplode'],
    Efeitos: ['emojiRain', 'confetti', 'spotlight', 'screenFx'],
    'Objetos 3D': ['morph3d'],
    'Vidro líquido': ['liquidLens', 'liquidSplit', 'liquidIsland', 'liquidPhrase', 'liquidText'],
    'Vidro e câmera': ['glassCard', 'cameraPath', 'tapCursor', 'sceneMaterial'],
    Anúncio: ['adStep', 'adCompare', 'adIdentity', 'adPrompt', 'adCta', 'adHud'],
    Cenários: [
      'scenePlace', 'sceneRays', 'sceneTunnel', 'sceneCode', 'sceneOrbit', 'sceneBlocks', 'sceneEditTrack', 'sceneMarquee', 'sceneAurora',
    ],
  },
  transition: {
    Rápidas: ['fastPhone', 'fastWhip', 'fastCube', 'fastFlip', 'fastDive', 'fastRoll', 'fastDoor', 'fastStack', 'fastJelly', 'fastSwirl'],
    'Vidro líquido': ['liquidDrop', 'liquidWave', 'liquidMelt', 'liquidMerge', 'liquidPill', 'liquidRibs'],
    'Curva 3D': ['bendRoll', 'bendGlobe', 'bendPage', 'bendCloth', 'bendTwist', 'bendPrisms'],
    Suaves: ['fade', 'blurDip', 'dream', 'lightLeak', 'ripple'],
    Movimento: [
      'whipPan', 'whipVertical', 'zoomBlur', 'zoomThrough', 'slideUp', 'push', 'spin', 'flip', 'shrink', 'stretch', 'shakeCut', 'speedLines',
    ],
    Cortinas: ['colorWipe', 'curtain', 'doors', 'blinds', 'stripes', 'slices', 'iris', 'bubble', 'checker'],
    'Camadas e fios': ['spaghetti', 'explodeLayers', 'elasticStrands', 'pixelSmear', 'genieSuck', 'spaceBlocks'],
    Luz: ['flash', 'strobe', 'colorFlash', 'negative', 'glitch', 'rgbSplit', 'tvOff', 'scan', 'burn'],
  },
  camera: {
    Zoom: ['punchZoom', 'crashZoom', 'triplePunch', 'stepZoom', 'zoomOut', 'beat', 'pulse'],
    Suaves: ['slowPush', 'breathe', 'drift', 'pan', 'sway', 'orbit', 'handheld', 'reframe'],
    Impacto: ['shake', 'rumble', 'drop', 'wobble', 'nod', 'shakeNo'],
    Giro: ['tilt', 'dutchRoll', 'vertigo'],
  },
};

const BRANDS: [string, RegExp][] = [
  ['Showreel Bubbly', /^bubblyShow/],
  ['Cinético Bubbly', /^bubblyKin/],
  ['Bubbly', /^(bubbly|sceneBubbly)/],
  ['WebCode', /^(webcode|sceneWebcode)/],
];
export const UNGROUPED = 'Outros';

const groupOf = (kind: PreviewKind, type: string) =>
  BRANDS.find(([, re]) => re.test(type))?.[0] ??
  Object.entries(GROUPS[kind]).find(([, types]) => types.includes(type))?.[0] ??
  UNGROUPED;

/** Separa os tipos nos grupos, na ordem do painel; grupo vazio não aparece. */
export const groupTypes = (kind: PreviewKind, types: string[]): { name: string; types: string[] }[] =>
  [...BRANDS.map(([name]) => name), ...Object.keys(GROUPS[kind]), UNGROUPED]
    .map((name) => ({ name, types: types.filter((t) => groupOf(kind, t) === name) }))
    .filter((g) => g.types.length);
