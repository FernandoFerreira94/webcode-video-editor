import { fontFamily } from '../type/fonts';
import { distanceField } from '../objeto3d/textures';

/** Tela de cada palavra: cobre 2,0 × 1,25 do mundo (os mesmos números de `word` no shader). */
const W = 1024;
const H = 640;
const UNIT = W / 2;
/** Largura e corpo máximos da palavra, em unidades do mundo. */
const FIT = 1.68;
const TALL = 0.53;
const LEAD = 0.98;

/** Cada frase vira um mapa de distâncias. A letra engorda no shader: é assim que a Quicksand fica com corpo de vidro. */
export const wordStack = (gl: WebGL2RenderingContext, phrases: readonly string[]) => {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R16F, W, H, phrases.length);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  phrases.forEach((phrase, layer) => {
    const lines = phrase.split('|');
    const font = (px: number) => `700 ${px}px ${fontFamily('quicksand')}`;
    c.clearRect(0, 0, W, H);
    c.letterSpacing = '0px';
    c.font = font(200);
    const widest = Math.max(...lines.map((l) => c.measureText(l).width / 200 + l.length * 0.02));
    const size = Math.min((FIT * UNIT) / widest, TALL * UNIT, (H * 0.94) / (lines.length * LEAD));
    c.font = font(size);
    c.letterSpacing = `${size * 0.02}px`;
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * LEAD + size * 0.34));
    const { data } = c.getImageData(0, 0, W, H);
    const field = distanceField(W, H, UNIT, (i) => data[i * 4 + 3] > 127);
    // A primeira linha da imagem é o topo; no mundo o y sobe.
    const flipped = new Float32Array(W * H);
    for (let y = 0; y < H; y++) flipped.set(field.subarray((H - 1 - y) * W, (H - y) * W), y * W);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, W, H, 1, gl.RED, gl.FLOAT, flipped);
  });
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
};
