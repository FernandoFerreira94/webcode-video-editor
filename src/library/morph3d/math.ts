/** Matrizes 4x4 em colunas, como o WebGL espera. */
export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];

const mat = (...v: number[]) => new Float32Array(v);

export const mul = (...list: Mat4[]): Mat4 =>
  list.reduce((a, b) => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return out;
  });

export const translate = (x: number, y: number, z: number) => mat(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1);
export const scale = (x: number, y: number, z: number) => mat(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
export const rotX = (a: number) => mat(1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1);
export const rotY = (a: number) => mat(Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1);
export const rotZ = (a: number) => mat(Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

export const apply = (m: Mat4, [x, y, z]: Vec3): Vec3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];

/** Lente centrada: `sx` e `sy` são quantas meias-telas cabem em uma unidade à distância 1. */
export const perspective = (sx: number, sy: number, near: number, far: number, jx = 0, jy = 0) =>
  mat(sx, 0, 0, 0, 0, sy, 0, 0, jx, jy, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0);
