/**
 * Uma única malha para todas as peças: um contorno de retângulo arredondado que caminha do centro da frente, pela
 * borda, até o centro das costas. Os vértices guardam só o papel de cada ponto; as medidas entram no shader. Assim o
 * vértice 812 do celular é o vértice 812 do notebook, e a deformação nunca rasga.
 *
 * Por vértice: canto (x, y de -1 a 1), direção para fora (x, y) | cos e sin do chanfro, distância do centro, frente ou costas.
 */
export type Mesh = { vertices: Float32Array; indices: Uint16Array };

export const slabMesh = (arc: number, straight: number, bevel: number, rings: number): Mesh => {
  const outline: number[][] = [];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  corners.forEach(([cx, cy], q) => {
    for (let i = 0; i <= arc; i++) {
      const a = ((q + i / arc) * Math.PI) / 2;
      outline.push([cx, cy, Math.cos(a), Math.sin(a)]);
    }
    const [nx, ny] = corners[(q + 1) % 4];
    const a = ((q + 1) * Math.PI) / 2;
    // O lado reto também é dividido: sem pontos no meio, a torção viraria uma dobra.
    for (let i = 1; i < straight; i++) outline.push([cx + ((nx - cx) * i) / straight, cy + ((ny - cy) * i) / straight, Math.cos(a), Math.sin(a)]);
  });

  const profile: number[][] = [];
  for (let i = 0; i <= rings; i++) profile.push([0, 1, i / rings, 1]);
  for (let i = 1; i <= bevel; i++) profile.push([Math.sin((i / bevel) * (Math.PI / 2)), Math.cos((i / bevel) * (Math.PI / 2)), 1, 1]);
  profile.push(...[...profile].reverse().map(([c, s, d]) => [c, -s, d, -1]));

  const n = outline.length;
  const vertices = new Float32Array(profile.flatMap((pr) => outline.flatMap((o) => [...o, ...pr])));
  const indices: number[] = [];
  for (let j = 0; j + 1 < profile.length; j++) {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [j * n + i, j * n + ((i + 1) % n), (j + 1) * n + i, (j + 1) * n + ((i + 1) % n)];
      indices.push(a, c, b, b, c, d);
    }
  }
  return { vertices, indices: new Uint16Array(indices) };
};

export type Key = { x: number; y: number; w: number; h: number; label: string };

const ROWS: [string, number][][] = [
  [['esc', 1.2], ...'1234567890-='.split('').map((k): [string, number] => [k, 1]), ['del', 1.8]],
  [['tab', 1.6], ...'QWERTYUIOP´['.split('').map((k): [string, number] => [k, 1]), [']', 1.4]],
  [['fixa', 1.9], ...'ASDFGHJKLÇ~'.split('').map((k): [string, number] => [k, 1]), ['enter', 2.1]],
  [['shift', 2.4], ...'ZXCVBNM,.;'.split('').map((k): [string, number] => [k, 1]), ['shift', 2.6]],
  [['fn', 1.2], ['ctrl', 1.2], ['alt', 1.4], ['', 6.4], ['alt', 1.4], ['ctrl', 1.2], ['‹', 1.1], ['›', 1.1]],
];

/** Teclas em fração da área do teclado (0 a 1, com y descendo do lado da dobradiça para o do usuário). */
export const keyboard: Key[] = ROWS.flatMap((row, r) => {
  const total = row.reduce((sum, [, w]) => sum + w, 0);
  let x = 0;
  return row.map(([label, w]) => {
    const key = { x: x / total, y: r / ROWS.length, w: w / total, h: 1 / ROWS.length, label };
    x += w;
    return key;
  });
});
