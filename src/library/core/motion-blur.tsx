import React from 'react';

/** Passos do desfoque, em px. Filtros prontos: o CSS só aceita desfoque igual para todos os lados. */
const STEP = 4;
const MAX = 64;
const steps = Array.from({ length: MAX / STEP }, (_, i) => (i + 1) * STEP);

/** Desfoque só na direção do movimento. Precisa de um <MotionBlurDefs /> na mesma página. */
export const motionBlur = (axis: 'x' | 'y', px: number) => {
  const n = Math.min(MAX, Math.round(px / STEP) * STEP);
  return n > 0 ? `url(#wc-blur-${axis}-${n})` : undefined;
};

/** Filtros usados por `motionBlur`. Não desenha nada. */
export const MotionBlurDefs: React.FC = () => (
  <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
    {(['x', 'y'] as const).map((axis) =>
      steps.map((n) => (
        <filter key={`${axis}${n}`} id={`wc-blur-${axis}-${n}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={axis === 'x' ? `${n} 0` : `0 ${n}`} />
        </filter>
      )),
    )}
  </svg>
);

/** Zoom que esconde a borda ao deslocar a imagem em `t` × `distance` (fração da tela), com folga para o desfoque. */
export const coverShift = (t: number, distance: number) => 1 + Math.abs(t) * (2 * distance + 0.2);

/** Zoom para um giro que passa de 90 graus: cresce até a diagonal e fica lá, em vez de pulsar a cada quarto de volta. */
export const coverSpin = (deg: number, width: number, height: number) => {
  const ratio = Math.max(width / height, height / width);
  const widest = (Math.atan(ratio) * 180) / Math.PI;
  return Math.abs(deg) < widest ? coverRotate(deg, width, height) : Math.hypot(1, ratio);
};

/** Zoom que mantém a tela coberta com a imagem girada em `deg`. */
export const coverRotate = (deg: number, width: number, height: number) => {
  const r = (deg * Math.PI) / 180;
  const ratio = Math.max(width / height, height / width);
  return Math.abs(Math.cos(r)) + Math.abs(Math.sin(r)) * ratio;
};
