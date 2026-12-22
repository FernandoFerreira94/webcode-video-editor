import { random } from 'remotion';
import { clamp01, mix, smooth } from './strands';

/** Distância da câmera, em px: a mesma conta do `perspective` do CSS. */
const CAMERA = 1700;
/** x, y, profundidade e w do vértice; x e y na cena; lugar dentro da face (0 a 1); face (0 = antes, 1 = depois, 2 = lateral); luz; quanto o bloco já se soltou. */
export const FLOATS = 11;

type V3 = readonly [number, number, number];

const inOut = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

/** Quanto cada bloco andou no seu próprio tempo: a onda sai de um canto e os vizinhos não vão todos juntos. */
const clock = (p: number, c: number, r: number, cols: number, rows: number, i: number) => {
  const wave = (c / Math.max(1, cols - 1)) * 0.35 + (r / Math.max(1, rows - 1)) * 0.65;
  return clamp01((p - wave * 0.26 - random(`bloco-${i}`) * 0.1) / 0.64);
};

/**
 * Triângulos dos blocos. Cada um é uma caixa: a cena de antes na frente, a de depois nas costas. Ele se solta para o
 * fundo, dá meia volta e encaixa; em p = 0 e p = 1 as faces ficam exatamente no lugar da tela.
 */
export const blockTriangles = (p: number, cols: number, rows: number, depth: number, width: number, height: number): Float32Array => {
  const out: number[] = [];
  const [bw, bh] = [width / cols, height / rows];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const u = clock(p, c, r, cols, rows, i);
      const loose = Math.sin(Math.PI * smooth(u));
      const [cx, cy] = [(c + 0.5) * bw, (r + 0.5) * bh];
      const turn = Math.PI * (inOut(u) + 0.06 * Math.sin(Math.PI * 2 * clamp01((u - 0.72) / 0.28)) * (1 - u) * 4);
      const tilt = loose * (random(`tomba-${i}`) - 0.5) * 1.5;
      const far = loose * mix(0.15, 1, random(`fundo-${i}`)) * depth;
      const spread = 1 + loose * 0.3 * (depth / 700);
      const thick = Math.min(bw, bh) * 0.24 * smooth(loose * 6);
      const center: V3 = [mix(width / 2, cx, spread), mix(height / 2, cy, spread) + loose * (random(`sobe-${i}`) - 0.5) * 160, -far];
      const [cy1, sy1, cx1, sx1] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
      const spin = ([x, y, z]: V3): V3 => {
        const [x1, z1] = [x * cy1 + z * sy1, -x * sy1 + z * cy1];
        return [x1, y * cx1 - z1 * sx1, y * sx1 + z1 * cx1];
      };
      const face = (corners: V3[], normal: V3, kind: number) => {
        const n = spin(normal);
        const pts = corners.map((q) => {
          const v = spin(q);
          return [center[0] + v[0], center[1] + v[1], center[2] + v[2]] as const;
        });
        // Costas viradas para a câmera não aparecem.
        const eye = [width / 2 - pts[0][0], height / 2 - pts[0][1], CAMERA - pts[0][2]];
        if (n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] <= 0) return;
        const light = clamp01(0.35 + 0.65 * n[2] - 0.25 * n[0] - 0.3 * n[1]);
        const vertex = pts.map(([x, y, z], k) => {
          const w = (CAMERA - z) / CAMERA;
          const [px, py] = [width / 2 + (x - width / 2) / w, height / 2 + (y - height / 2) / w];
          // Nas costas o bloco está do avesso: a coluna da esquerda mostra a direita da cena.
          const src = kind === 1 ? cx - corners[k][0] : cx + corners[k][0];
          return [((px / width) * 2 - 1) * w, ((py / height) * 2 - 1) * w, (-z / 6000) * w, w, src, cy + corners[k][1], k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0, kind, light, smooth(loose * 5)];
        });
        for (const k of [0, 1, 2, 0, 2, 3]) out.push(...vertex[k]);
      };
      // Um fio de sobra enquanto está encaixado, para a emenda não aparecer.
      const [x, y, z] = [bw / 2 + 0.4 * (1 - loose), bh / 2 + 0.4 * (1 - loose), thick / 2];
      const lift = z; // a face de frente fica no plano da tela quando encaixada
      const at = (a: number, b: number, s: number): V3 => [a * x, b * y, s * lift];
      face([at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)], [0, 0, 1], 0);
      face([at(-1, -1, -1), at(1, -1, -1), at(1, 1, -1), at(-1, 1, -1)], [0, 0, -1], 1);
      if (thick > 0.5) {
        face([at(1, -1, 1), at(1, -1, -1), at(1, 1, -1), at(1, 1, 1)], [1, 0, 0], 2);
        face([at(-1, -1, 1), at(-1, -1, -1), at(-1, 1, -1), at(-1, 1, 1)], [-1, 0, 0], 2);
        face([at(-1, -1, 1), at(1, -1, 1), at(1, -1, -1), at(-1, -1, -1)], [0, -1, 0], 2);
        face([at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1)], [0, 1, 0], 2);
      }
    }
  return new Float32Array(out);
};
