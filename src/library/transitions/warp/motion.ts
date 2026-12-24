import { clamp, smooth } from '../fast/motion';

/**
 * Tempo das transições de vidro e de 3D. Funções puras de p (0 a 1, corte em 0.5), para os testes conferirem
 * que cada uma começa parada na cena de antes e termina parada na de depois.
 */

/** Avanço de líquido: arranca e freia macio, com o meio rápido. Menos seco que `travel`, porque líquido tem peso. */
export const flow = (p: number, power = 2.3) => {
  const x = clamp(p);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, power) : 1 - 0.5 * Math.pow(2 - 2 * x, power);
};

/** Sobe, segura e desce: quanto a cena está fora do lugar. Zero exato nas pontas. */
export const away = (p: number, rise = 0.32, fall = 0.36) => smooth(p, 0, rise) * (1 - smooth(p, 1 - fall, 1));

/** Avanço de objeto 3D: passa uns 2% do ponto e volta, como peça pesada que encaixa. Termina em 1 exato. */
export const settle = (p: number) => {
  const x = clamp(p);
  const over = x > 0.6 ? 0.022 * Math.sin(((x - 0.6) / 0.4) * Math.PI) ** 2 : 0;
  return flow(x, 2.6) + over;
};
