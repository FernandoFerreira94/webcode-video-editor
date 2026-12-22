/**
 * Matemática das transições rápidas. Tudo é função de p (0 a 1, corte em 0.5), sem React,
 * para os testes conferirem continuidade e cobertura.
 */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Trecho [a, b] de p virando 0 a 1, com entrada e saída suaves. */
export const smooth = (p: number, a: number, b: number) => {
  const k = clamp((p - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Quanto o obturador fica aberto em cada quadro: 0.5 = 180 graus, o padrão do cinema. */
const SHUTTER = 0.5;

/**
 * Curva de todas as rápidas: 0 → 1 com a maior velocidade exatamente no corte.
 * Sai acelerando e chega como mola amortecida, passa ~3% do ponto e assenta.
 * PEAK é o expoente da ida, a velocidade no corte e o dobro dele a frequência da mola: assim as duas metades se
 * encontram com o mesmo valor, a mesma velocidade e sem tranco. No fim a mola é apagada para dar 1 exato.
 */
const PEAK = 3.4;
export const travel = (p: number) => {
  const x = clamp(p);
  if (x < 0.5) return 0.5 * Math.pow(2 * x, PEAK);
  const u = x - 0.5;
  return 1 - 0.5 * Math.exp(-2 * PEAK * u) * Math.cos(2 * PEAK * u) * (1 - Math.pow(2 * u, 6));
};

/** Pico no corte como `travel`, mas sem passar do ponto. */
export const glide = (p: number) => {
  const x = clamp(p);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, 3) : 1 - 0.5 * Math.pow(2 - 2 * x, 3);
};

/** Caminho andado com o obturador aberto no quadro atual (na unidade de `f`). Zero nas pontas: a cena para nítida. */
export const smear = (f: (p: number) => number, p: number, frames: number) => {
  const h = SHUTTER / frames / 2;
  return p > 0 && p < 1 ? f(clamp(p + h)) - f(clamp(p - h)) : 0;
};

/** Sigma do desfoque gaussiano que equivale a um rastro reto de `length` px. */
export const sigma = (length: number) => Math.abs(length) / Math.sqrt(12);

/** Zoom que cobre a tela com uma face girada `deg` em volta do meio dela, vista com perspectiva `depth`. */
export const coverTilt = (deg: number, half: number, depth: number) => {
  const r = Math.abs((deg * Math.PI) / 180);
  return (1 + (half * Math.sin(r)) / depth) / Math.cos(r);
};

/**
 * Celular: recuo, giro do aparelho em volta de si e, no modo deitado, o aparelho tomba 90 graus e a câmera
 * gira o mundo de volta enquanto mergulha. A soma dos dois tombos é zero nas pontas: a cena nova termina em pé.
 */
export const phonePath = (p: number, lying: boolean) => {
  const dive = smooth(p, 0.58, 0.95);
  return {
    pull: smooth(p, 0, 0.34) * (1 - dive),
    spin: glide(clamp((p - 0.06) / (lying ? 0.7 : 0.84))) * 360,
    tumble: lying ? -90 * smooth(p, 0.06, 0.56) : 0,
    camera: lying ? 90 * smooth(p, 0.5, 0.93) : 0,
  };
};

/** Mergulho: escala da cena de fora, escala da que nasce dentro e quanto a abertura dela já é a tela (0 = bolinha, 1 = retângulo). */
export const divePath = (p: number) => {
  const d = travel(p);
  const inner = lerp(0.2, 1, d) + 0.05 * Math.max(0, Math.sin(clamp((p - 0.55) / 0.45) * Math.PI));
  return { outer: Math.exp(2.4 * d), inner, open: smooth(p, 0.1, 0.3), square: smooth(p, 0.34, 0.62) };
};

/** Gelatina: curva da borda, em alturas de tela. Incha com a velocidade e balança ao parar. */
export const jellyBulge = (p: number) =>
  p < 0.5 ? 0.16 * Math.pow(2 * p, 2) : 0.16 * Math.exp(-7 * (p - 0.5)) * Math.cos(14 * (p - 0.5));
