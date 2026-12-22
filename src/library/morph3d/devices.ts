/**
 * Os aparelhos em números. Todo objeto usa as mesmas peças (painel, base, haste, botão, câmera, teclas); só mudam as
 * medidas. É isso que deixa o celular virar computador de verdade: cada peça tem uma irmã no outro objeto, e o que
 * ele não usa fica encolhido dentro do corpo, pronto para nascer dali.
 *
 * Unidade: 1 ≈ 300 px na tela 1080x1920. O eixo y sobe, o z vem para a câmera, o chão é y = 0.
 */
export const deviceIds = ['celular', 'notebook', 'monitor', 'tablet', 'relogio'] as const;
export type DeviceId = (typeof deviceIds)[number];

/** Só números, para qualquer par de aparelhos se misturar campo a campo. */
export type Rig = {
  // Painel: o corpo do celular, a tampa do notebook, o visor do monitor.
  panelW: number;
  panelH: number;
  panelD: number;
  panelR: number;
  panelBevel: number;
  /** Inclinação para trás, em radianos. */
  tilt: number;
  /** Altura e profundidade da borda de baixo do painel: é nela que tudo se prende. */
  footY: number;
  footZ: number;
  // Tela: distância das bordas do painel e raio dos cantos.
  bezelTop: number;
  bezelBottom: number;
  bezelSide: number;
  screenR: number;
  // Câmera da frente (medida do topo do painel) e relevo de câmeras das costas.
  camY: number;
  camR: number;
  island: number;
  // Botão lateral, que no relógio é a coroa.
  buttonY: number;
  buttonLen: number;
  buttonOut: number;
  buttonD: number;
  // Base: teclado do notebook, pé do monitor, pulseira de baixo. Presa em (footY + baseY, footZ + baseZ).
  baseW: number;
  baseL: number;
  baseD: number;
  baseR: number;
  /** 0 = continua o painel para baixo; PI/2 = deitada para a frente. */
  baseAngle: number;
  baseY: number;
  baseZ: number;
  baseCurl: number;
  // Haste: dobradiça do notebook, pescoço do monitor, pulseira de cima. Vai do ponto 0 ao ponto 1, a partir do pé.
  neckW: number;
  neckD: number;
  neckR: number;
  neckY0: number;
  neckZ0: number;
  neckY1: number;
  neckZ1: number;
  neckCurl: number;
  /** 0 = metal, 1 = borracha (pulseira). */
  rubber: number;
  keys: number;
  // Enquadramento.
  focusY: number;
  pitch: number;
  /** Tamanho na tela e quanto do giro pedido ele aceita: objeto largo gira menos para não sair do quadro. */
  zoom: number;
  swing: number;
  /** Quanto o objeto flutua; quem tem base fica pousado. */
  float: number;
};

const phone: Rig = {
  panelW: 1.62, panelH: 3.36, panelD: 0.17, panelR: 0.27, panelBevel: 0.06, tilt: 0, footY: 0.42, footZ: 0,
  bezelTop: 0.055, bezelBottom: 0.055, bezelSide: 0.055, screenR: 0.215,
  camY: 0.165, camR: 0.042, island: 1, buttonY: 0.55, buttonLen: 0.42, buttonOut: 0.014, buttonD: 0.05,
  baseW: 1.3, baseL: 0.3, baseD: 0.09, baseR: 0.14, baseAngle: 0, baseY: 0.45, baseZ: 0, baseCurl: 0,
  neckW: 0.8, neckD: 0.06, neckR: 0.03, neckY0: 1, neckZ0: 0, neckY1: 0.8, neckZ1: 0, neckCurl: 0,
  rubber: 0, keys: 0, focusY: 2.1, pitch: 0.1, zoom: 1, swing: 1, float: 1,
};

export const devices: Record<DeviceId, Rig> = {
  celular: phone,
  tablet: {
    ...phone,
    panelW: 2.56, panelH: 3.4, panelD: 0.12, panelR: 0.2, panelBevel: 0.045,
    bezelTop: 0.13, bezelBottom: 0.13, bezelSide: 0.13, screenR: 0.08,
    camY: 0.066, camR: 0.018, island: 0.55, buttonY: 1.2, buttonLen: 0.3, buttonOut: 0.01, buttonD: 0.04,
    baseW: 2, baseD: 0.06, neckW: 1.4, neckD: 0.04,
  },
  notebook: {
    ...phone,
    panelW: 3.06, panelH: 1.98, panelD: 0.07, panelR: 0.13, panelBevel: 0.026, tilt: 0.32, footY: 0.15, footZ: -0.95,
    bezelTop: 0.085, bezelBottom: 0.1, bezelSide: 0.07, screenR: 0.045,
    camY: 0.043, camR: 0.012, island: 0, buttonY: 0, buttonLen: 0.1, buttonOut: -0.04, buttonD: 0.03,
    baseW: 3.06, baseL: 2.08, baseD: 0.115, baseR: 0.13, baseAngle: Math.PI / 2, baseY: -0.07, baseZ: -0.03,
    neckW: 2.5, neckD: 0.075, neckR: 0.036, neckY0: 0.035, neckZ0: -0.012, neckY1: -0.05, neckZ1: 0,
    keys: 1, focusY: 0.98, pitch: 0.36, zoom: 0.87, swing: 0.74, float: 0,
  },
  monitor: {
    ...phone,
    panelW: 3.3, panelH: 1.98, panelD: 0.1, panelR: 0.1, panelBevel: 0.036, tilt: 0.03, footY: 0.72, footZ: 0,
    bezelTop: 0.06, bezelBottom: 0.06, bezelSide: 0.06, screenR: 0.045,
    camY: 0.03, camR: 0.009, island: 0, buttonY: 0, buttonLen: 0.1, buttonOut: -0.04, buttonD: 0.03,
    baseW: 1.25, baseL: 0.95, baseD: 0.05, baseR: 0.1, baseAngle: Math.PI / 2, baseY: -0.685, baseZ: -0.62,
    neckW: 0.46, neckD: 0.07, neckR: 0.035, neckY0: 1.05, neckZ0: -0.1, neckY1: -0.68, neckZ1: -0.3,
    focusY: 1.42, pitch: 0.16, zoom: 0.98, swing: 0.85, float: 0,
  },
  relogio: {
    ...phone,
    panelW: 1.62, panelH: 1.94, panelD: 0.4, panelR: 0.5, panelBevel: 0.17, footY: 1.2,
    bezelTop: 0.13, bezelBottom: 0.13, bezelSide: 0.13, screenR: 0.33,
    camY: 0.3, camR: 0, island: 0, buttonY: 0.32, buttonLen: 0.34, buttonOut: 0.075, buttonD: 0.2,
    baseW: 1.16, baseL: 1.75, baseD: 0.12, baseR: 0.24, baseY: 0.1, baseZ: -0.06, baseCurl: -0.95,
    neckW: 1.16, neckD: 0.12, neckR: 0.24, neckY0: 1.84, neckZ0: -0.06, neckY1: 3.59, neckZ1: -0.06, neckCurl: 0.95,
    rubber: 1, focusY: 2.3, pitch: 0.12, zoom: 0.88,
  },
};
