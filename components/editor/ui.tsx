import React from 'react';

/** Ícones de traço do editor (mesmo desenho da prancha Estúdio). */
const PATHS = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  back: '<path d="M19 5v14L9 12zM6 5v14"/>',
  fwd: '<path d="M5 5v14l10-7zM18 5v14"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',
  motion: '<path d="m11 4 1.9 5.6 5.6 1.9-5.6 1.9L11 19l-1.9-5.6-5.6-1.9 5.6-1.9zM19 3v4M17 5h4M19 17v4M17 19h4"/>',
  trans: '<rect x="3" y="5" width="8" height="14" rx="2"/><path d="M15 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4M14 12h4"/>',
  cam: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
  som: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
  midia: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 6"/>',
  leg: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 14h5M15 14h2M7 10h2M12 10h5"/>',
  voz: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  busca: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  nota: '<path d="M20 12a8 8 0 0 1-11.5 7.2L4 20l.9-4.300A8 8 0 1 1 20 12z"/>',
  copia: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  corte: '<circle cx="6" cy="6" r="2.500"/><circle cx="6" cy="18" r="2.500"/><path d="M8.200 7.500 20 17M8.200 16.500 20 7"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.500"/>',
  volta: '<path d="m14 6-6 6 6 6"/>',
  envia: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  baixa: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  cheia: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
} as const;

export type IconName = keyof typeof PATHS;

export const Icon: React.FC<{ name: IconName; size?: number }> = ({ name, size = 18 }) => (
  <svg
    className="ic"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: PATHS[name] }}
  />
);

/** Nome que o Fernando lê na tela; o "type" do project.json continua o mesmo. */
const NAMES: Record<string, string> = {
  punchTitle: 'Título de impacto',
  serifAccent: 'Frase em destaque',
  typeOn: 'Caixa de digitação',
  counter: 'Número que conta',
  barChart: 'Gráfico de barras',
  drawShape: 'Desenho à mão',
  iconPop: 'Ícone que salta',
  listReveal: 'Lista',
  imageCard: 'Imagem',
  flash: 'Clarão',
  whipPan: 'Chicote',
  zoomBlur: 'Zoom com desfoque',
  colorWipe: 'Cortina de cor',
  iris: 'Íris',
  glitch: 'Falha digital',
  slideUp: 'Empurrar para cima',
  punchZoom: 'Zoom',
  slowPush: 'Aproximar',
  shake: 'Tremida',
  tilt: 'Inclinação',
  sceneRays: 'Cenário: raios',
  sceneTunnel: 'Cenário: túnel',
  sceneCode: 'Cenário: código',
  bubblyLogo: 'Bubbly: logo',
  bubblyMascot: 'Bubbly: Bolha',
  bubblyAgenda: 'Bubbly: agenda',
  bubblyTitle: 'Bubbly: título',
  bubblyPop: 'Bubbly: bolhas',
  sceneBubbly: 'Bubbly: cenário',
  bubblyChat: 'Bubbly: conversa',
  bubblyAlert: 'Bubbly: avisos',
  bubblyMonth: 'Bubbly: mês',
  bubblyCta: 'Bubbly: botão final',
  bubblyWave: 'Bubbly: onda',
  sceneBubblySky: 'Bubbly: céu',
  webcodeLogo: 'WebCode: logo',
  webcodeTitle: 'WebCode: título',
  webcodeWindow: 'WebCode: site',
  webcodeGate: 'WebCode: portal',
  sceneWebcode: 'WebCode: cenário',
  webcodeTerminal: 'WebCode: código',
  webcodeAutomation: 'WebCode: automação',
  webcodeDashboard: 'WebCode: painel',
  webcodeLayers: 'WebCode: camadas',
  webcodeCta: 'WebCode: botão final',
  webcodeSlats: 'WebCode: lâminas',
  sceneWebcodeCircuit: 'WebCode: circuito',
  sceneOrbit: 'Cenário: órbita',
  sceneBlocks: 'Cenário: telas',
  sceneEditTrack: 'Cenário: edição',
  sceneMarquee: 'Cenário: letreiro',
  sceneAurora: 'Cenário: luzes',
  adStep: 'Anúncio: etapa riscada',
  adCompare: 'Anúncio: antes e depois',
  adIdentity: 'Anúncio: identidade',
  adPrompt: 'Anúncio: pedido à IA',
  adCta: 'Anúncio: botão final',
  adHud: 'Anúncio: visor',
  scenePlace: 'Cenário: lugar',
};
export const friendly = (type: string) => NAMES[type] ?? type;

/** "sfx/whoosh-01.mp3" → "whoosh-01" */
export const soundName = (src: string) => src.replace(/^.*\//, '').replace(/\.\w+$/, '');

/** 71.3 → "1:11" */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
