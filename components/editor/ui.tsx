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

const G = 'font-family="Geist, system-ui" text-anchor="middle"';
const ART: Record<string, string> = {
  counter: `<g ${G}><text x="135" y="138" font-size="112" font-weight="800" fill="#fff">3</text><text x="135" y="166" font-size="24" font-weight="700" fill="#FF8A58">segundos</text></g>`,
  punchTitle: `<g ${G} font-weight="800"><text x="135" y="92" font-size="36" fill="#fff">PERDENDO</text><rect x="38" y="104" width="194" height="46" rx="6" fill="#FF6A2B"/><text x="135" y="139" font-size="36" fill="#190903">CLIENTES</text></g>`,
  listReveal: [0, 1, 2]
    .map((i) => `<rect x="36" y="${56 + i * 44}" width="198" height="36" rx="10" fill="#fff"/><circle cx="56" cy="${74 + i * 44}" r="11" fill="#FF6A2B"/><rect x="76" y="${69 + i * 44}" width="${120 - i * 22}" height="10" rx="5" fill="#15151a"/>`)
    .join(''),
  imageCard: `<g transform="rotate(-5 135 124)"><rect x="88" y="34" width="94" height="168" rx="16" fill="#0b0b0e" stroke="#fff" stroke-width="3"/><rect x="96" y="43" width="78" height="150" rx="9" fill="#f3f4f6"/><rect x="103" y="52" width="64" height="44" rx="5" fill="#cfd5de"/><rect x="103" y="104" width="50" height="7" rx="3" fill="#8f98a6"/><rect x="103" y="116" width="38" height="7" rx="3" fill="#c3c9d2"/></g>`,
  drawShape: `<g fill="none" stroke="#FF6A2B" stroke-width="7" stroke-linecap="round"><path d="M50 104c8-46 142-58 170-12s-34 62-100 58-82-24-64-56"/><path d="M204 156c10 14 6 28-12 38M196 176l-5 19 20 2"/></g>`,
  serifAccent: `<g ${G} fill="#fff"><text x="135" y="94" font-weight="600" font-size="26">Uma página,</text><text x="135" y="140" font-family="Georgia, serif" font-style="italic" font-size="46" fill="#FFB08C">uma ação</text></g>`,
  barChart: `<rect x="34" y="40" width="202" height="150" rx="16" fill="#101014" opacity=".88"/><rect x="66" y="128" width="50" height="38" rx="6" fill="#70737d"/><rect x="154" y="60" width="50" height="106" rx="6" fill="#FF6A2B"/>`,
  typeOn: `<rect x="28" y="78" width="214" height="58" rx="18" fill="#fff"/><text x="46" y="115" font-family="Geist, system-ui" font-weight="600" font-size="23" fill="#15151a">SITE<tspan fill="#FF5A1F">|</tspan></text><circle cx="216" cy="107" r="16" fill="#FF6A2B"/>`,
  iconPop: `<text x="135" y="150" font-size="96" text-anchor="middle">🔥</text>`,
};

/** Miniatura da biblioteca: mostra o que a animação desenha, sem precisar ler a descrição. */
export const Thumb: React.FC<{ type: string; fallback: IconName }> = ({ type, fallback }) =>
  ART[type] ? (
    <svg className="mini" viewBox="10 26 250 182" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART[type] }} />
  ) : (
    <Icon name={fallback} size={30} />
  );
