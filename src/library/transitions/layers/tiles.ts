export type Tile = { x: number; y: number; scale: number };
/** Ladrilhos de `width` x `height` px, contados da esquerda para a direita e de cima para baixo. */
export type Grid = { width: number; height: number; cols: number; rows: number };

/**
 * Para cada ladrilho, o meio do deslocamento (px inteiros, para não borrar) e a `scale` do feDisplacementMap que
 * alcança os dois extremos. `field` é o mapa reduzido (um ponto a cada `skip` px da tela): x na cena, y na cena, cobertura, livre.
 * O que não cobre nada não conta.
 */
export const readTiles = (field: Float32Array, width: number, height: number, skip: { x: number; y: number }, grid: Grid): Tile[] => {
  const range = Array.from({ length: grid.cols * grid.rows }, () => [Infinity, -Infinity, Infinity, -Infinity]);
  for (let y = 0; y < height; y++) {
    const row = Math.floor(((y + 0.5) * skip.y) / grid.height) * grid.cols;
    for (let x = 0; x < width; x++) {
      const k = (y * width + x) * 4;
      if (field[k + 2] <= 0) continue;
      const r = range[row + Math.floor(((x + 0.5) * skip.x) / grid.width)];
      const [dx, dy] = [field[k] - (x + 0.5) * skip.x, field[k + 1] - (y + 0.5) * skip.y];
      if (dx < r[0]) r[0] = dx;
      if (dx > r[1]) r[1] = dx;
      if (dy < r[2]) r[2] = dy;
      if (dy > r[3]) r[3] = dy;
    }
  }
  return range.map(([x0, x1, y0, y1]) =>
    x0 > x1 ? { x: 0, y: 0, scale: 1 } : { x: Math.round((x0 + x1) / 2), y: Math.round((y0 + y1) / 2), scale: Math.max(x1 - x0, y1 - y0) * 1.06 + 8 },
  );
};
