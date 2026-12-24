import { fontFamily } from '../type/fonts';
import { BUBBLY } from '../brand/colors';
import { VISITS, type Cells } from './timeline';

type GL = WebGL2RenderingContext;

/** Área que a textura do nome cobre no mundo: 6,4 × 3,2 (a mesma de `word` no shader). */
const W = 1024;
const H = 512;
const UNIT = W / 6.4;
/** Largura do nome na tela, em unidades do mundo. */
const WORD = 4.9;

/** Distância ao quadrado até o pixel mais perto, numa linha (Felzenszwalb). */
const sweep = (f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) => {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r));
    } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
};
const distances = (W: number, H: number, seed: (i: number) => boolean) => {
  const grid = Float64Array.from({ length: W * H }, (_, i) => (seed(i) ? 0 : 1e12));
  const n = Math.max(W, H);
  const [f, d, v, z] = [new Float64Array(n), new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) f[y] = grid[y * W + x];
    sweep(f, H, d, v, z);
    for (let y = 0; y < H; y++) grid[y * W + x] = d[y];
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) f[x] = grid[y * W + x];
    sweep(f, W, d, v, z);
    for (let x = 0; x < W; x++) grid[y * W + x] = Math.sqrt(d[x]);
  }
  return grid;
};

/** Distância até a borda do desenho, em unidades do mundo: negativa dentro. `soften` tira o vinco do meio da letra e o serrilhado. */
export const distanceField = (w: number, h: number, unit: number, ink: (i: number) => boolean, soften = 2) => {
  const [away, inside] = [distances(w, h, ink), distances(w, h, (i) => !ink(i))];
  const raw = Float32Array.from(away, (d, i) => (d > 0 ? d - 0.5 : 0.5 - inside[i]) / unit);
  const field = raw.slice();
  const n = (2 * soften + 1) ** 2;
  for (let y = soften; y < h - soften; y++)
    for (let x = soften; x < w - soften; x++) {
      let sum = 0;
      for (let j = -soften; j <= soften; j++) for (let i = -soften; i <= soften; i++) sum += raw[(y + j) * w + x + i];
      field[y * w + x] = sum / n;
    }
  return field;
};

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: true })!;
};

/** O nome "bubbly" como mapa de distâncias, e onde cada letra começa e acaba. */
export const wordField = (gl: GL): { tex: WebGLTexture; cells: Cells } => {
  const text = 'bubbly';
  const c = canvasOf(W, H);
  const font = (px: number) => `900 ${px}px ${fontFamily('nunito')}`;
  c.font = font(200);
  const size = (200 * WORD * UNIT) / c.measureText(text).width;
  c.font = font(size);
  const width = c.measureText(text).width;
  const left = (W - width) / 2;
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';
  c.fillText(text, left, H / 2 + size * 0.24);
  const cells = [...text].map((_, i) => {
    const a = c.measureText(text.slice(0, i)).width;
    const b = c.measureText(text.slice(0, i + 1)).width;
    return [(left + (a + b) / 2 - W / 2) / UNIT, (b - a) / 2 / UNIT] as [number, number];
  });
  const { data } = c.getImageData(0, 0, W, H);
  const ink = (i: number) => data[i * 4 + 3] > 127;
  const field = distanceField(W, H, UNIT, ink);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, field);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { tex, cells };
};

/** Pilha de imagens do mesmo tamanho, uma por camada. */
export const stack = (gl: GL, w: number, h: number, layers: (HTMLCanvasElement | HTMLImageElement)[]) => {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, layers.length);
  layers.forEach((source, i) => {
    const c = canvasOf(w, h);
    c.drawImage(source, 0, 0, w, h);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
  });
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
};

export const SCREEN_SIZE = [720, 1552] as const;
export const CARD_SIZE = [1024, 512] as const;

const PEOPLE = [
  { name: 'Rafael Dias', initials: 'RD', service: 'Corte', when: 'amanhã às 10:30', reply: 'Confirmado! Até amanhã' },
  { name: 'Marina Lopes', initials: 'ML', service: 'Escova', when: 'amanhã às 11:15', reply: 'Confirmado! Obrigada' },
  { name: 'Ana Souza', initials: 'AS', service: 'Manicure', when: 'amanhã às 14:00', reply: 'Confirmado! Já estou pronta' },
];

const body = fontFamily('quicksand');
const display = fontFamily('nunito');

/** Recados da esteira (0 a 2 lembretes, 3 a 5 respostas), moeda (6), folhas do calendário (7 e 8) e atendimentos (9 a 13 por fazer, 14 a 18 concluídos). */
export const drawCards = (): HTMLCanvasElement[] => {
  const [w, h] = CARD_SIZE;
  const sheet = (bg: string, paint: (c: CanvasRenderingContext2D) => void) => {
    const c = canvasOf(w, h);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'alphabetic';
    paint(c);
    return c.canvas;
  };
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, font = body, weight = 700) => {
    c.font = `${weight} ${size}px ${font}`;
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  const header = (c: CanvasRenderingContext2D, p: (typeof PEOPLE)[number], tag: string, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(118, 112, 58, 0, 7);
    c.fill();
    c.textAlign = 'center';
    text(c, p.initials, 118, 130, 48, '#fff');
    c.textAlign = 'left';
    text(c, p.name, 204, 106, 56, BUBBLY.ink);
    text(c, tag, 204, 158, 38, '#4B4761');
  };
  const reminders = PEOPLE.map((p) =>
    sheet('#D5F8C6', (c) => {
      header(c, p, 'Lembrete automático', '#2E9E63');
      text(c, `Seu horário de ${p.service} é`, 60, 276, 58, BUBBLY.ink);
      text(c, `${p.when} 😊`, 60, 350, 58, BUBBLY.ink);
      text(c, 'Pode me confirmar?', 60, 446, 58, BUBBLY.ink);
    }));
  const replies = PEOPLE.map((p) =>
    sheet('#FFFFFF', (c) => {
      header(c, p, 'Resposta do cliente', BUBBLY.primary);
      text(c, p.reply, 60, 292, 62, BUBBLY.ink);
      c.fillStyle = BUBBLY.okBg;
      c.beginPath();
      c.roundRect(56, 344, 620, 104, 52);
      c.fill();
      c.strokeStyle = BUBBLY.ok;
      c.lineWidth = 13;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(98, 398);
      c.lineTo(118, 418);
      c.lineTo(154, 376);
      c.stroke();
      text(c, 'Agenda atualizada', 184, 412, 50, BUBBLY.ok);
    }));
  const coin = sheet('#FFC44D', (c) => {
    c.strokeStyle = '#E79A1E';
    c.lineWidth = 16;
    c.beginPath();
    c.arc(256, 256, 226, 0, 7);
    c.stroke();
    c.textAlign = 'center';
    text(c, 'R$', 256, 338, 236, '#A85F00', display, 900);
  });
  const page = (day: string, week: string, booked: boolean) =>
    sheet('#FFFFFF', (c) => {
      c.fillStyle = BUBBLY.primary;
      c.fillRect(0, 0, 512, 128);
      c.textAlign = 'center';
      text(c, 'DEZEMBRO', 256, 88, 54, '#fff', display, 900);
      text(c, day, 256, 340, 236, BUBBLY.ink, display, 900);
      text(c, week, 256, 396, 44, BUBBLY.muted);
      if (!booked) return;
      c.fillStyle = BUBBLY.soft;
      c.beginPath();
      c.roundRect(48, 420, 300, 66, 33);
      c.fill();
      text(c, '11:15 Marina', 198, 466, 40, BUBBLY.primary);
    });
  const visit = (done: boolean) => (v: (typeof VISITS)[number]) =>
    sheet('#FFFFFF', (c) => {
      text(c, v.time, 64, 222, 190, BUBBLY.ink, display, 900);
      text(c, v.name, 68, 346, 86, BUBBLY.ink);
      text(c, done ? 'Concluído' : v.service, 68, 436, 64, done ? BUBBLY.ok : BUBBLY.muted);
      c.fillStyle = done ? BUBBLY.ok : BUBBLY.soft;
      c.beginPath();
      c.arc(838, 160, 104, 0, 7);
      c.fill();
      if (!done) {
        c.textAlign = 'center';
        text(c, v.name.split(' ').map((n) => n[0]).join(''), 838, 192, 88, BUBBLY.primary);
        return;
      }
      c.strokeStyle = '#fff';
      c.lineWidth = 24;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(788, 164);
      c.lineTo(824, 200);
      c.lineTo(890, 124);
      c.stroke();
    });
  return [...reminders, ...replies, coin, page('3', 'quinta-feira', false), page('4', 'sexta-feira', true), ...VISITS.map(visit(false)), ...VISITS.map(visit(true))];
};
