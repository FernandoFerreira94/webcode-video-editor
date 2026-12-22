import React, { useEffect, useId, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';

type Field = 'zoom' | 'spin' | 'twirl';
type FieldMap = { href: string; reach: number };

/** O mapa tem um quarto do tamanho da cena: o campo é liso, então ampliar não perde nada. */
const MAP_SCALE = 4;
const maps = new Map<string, FieldMap>();

/** Para onde cada ponto busca a imagem, em px, com `dx`/`dy` medidos do foco e `ex`/`ey` do meio da tela (-1 a 1 na borda). */
const fieldAt = (field: Field, sign: number, dx: number, dy: number, ex: number, ey: number, reach: number): [number, number] => {
  if (field === 'zoom') return [-dx, -dy];
  if (field === 'spin') return [dy, -dx];
  // Redemoinho: o miolo gira mais, a borda da tela fica parada (senão entraria vazio), e tudo é puxado para o centro.
  const r = Math.min(1, Math.hypot(dx, dy) / reach);
  const f = (1 - r * r) ** 2 * (1 - ex ** 4) * (1 - ey ** 4);
  return [(sign * dy + 0.25 * dx) * f, (-sign * dx + 0.25 * dy) * f];
};

/**
 * Mapa do feDisplacementMap: vermelho = quanto buscar na horizontal, verde = na vertical, 128 = parado.
 * São só 256 níveis, então os valores são esticados até o maior deslocamento (`reach`): sem isso a imagem serrilha.
 */
const fieldMap = (field: Field, sign: number, width: number, height: number, fx: number, fy: number): FieldMap => {
  const key = [field, sign, width, height, fx, fy].join();
  const known = maps.get(key);
  if (known) return known;
  const w = Math.ceil(width / MAP_SCALE);
  const h = Math.ceil(height / MAP_SCALE);
  const vectors = new Float32Array(w * h * 2);
  let reach = 1;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w) * width;
      const y = ((j + 0.5) / h) * height;
      const v = fieldAt(field, sign, x - fx * width, y - fy * height, (2 * x) / width - 1, (2 * y) / height - 1, height * 0.55);
      vectors.set(v, (j * w + i) * 2);
      reach = Math.max(reach, Math.abs(v[0]), Math.abs(v[1]));
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    image.data[i * 4] = 128 + (vectors[i * 2] / reach) * 127;
    image.data[i * 4 + 1] = 128 + (vectors[i * 2 + 1] / reach) * 127;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const made = { href: canvas.toDataURL(), reach };
  maps.set(key, made);
  return made;
};

/** Segura a foto do quadro até o navegador ter o mapa decodificado; sem ele a imagem inteira sairia do lugar. */
const useDecoded = (href: string) => {
  const [handle] = useState(() => delayRender('mapa da lente'));
  useEffect(() => {
    const image = new Image();
    image.src = href;
    const done = () => requestAnimationFrame(() => continueRender(handle));
    image.decode().then(done, done);
    return () => continueRender(handle);
  }, [href, handle]);
};

/**
 * Desfoque de câmera que o CSS não tem: rastro em direção ao foco (zoom) ou em arco (giro).
 * Cada passada mistura a imagem com ela mesma deslocada, com metade da distância da anterior:
 * 5 passadas dão 32 amostras com uma única cópia da cena, em vez de 32 cenas desenhadas.
 * `amount` é a fração do raio (zoom) ou os radianos (giro) percorridos no quadro.
 * `bend` (radianos no centro, só no redemoinho) torce a imagem sem misturar.
 */
export const Lens: React.FC<{
  field: Field;
  amount: number;
  bend?: number;
  width: number;
  height: number;
  focus?: [number, number];
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ field, amount, bend = 0, width, height, focus = [0.5, 0.5], style, children }) => {
  const id = useId();
  const twist = Math.abs(bend);
  const { href, reach } = fieldMap(field, bend < 0 ? -1 : 1, width, height, focus[0], focus[1]);
  useDecoded(href);
  const steps: React.ReactNode[] = [];
  let last = 'SourceGraphic';
  const move = (radians: number, out: string) => (
    <feDisplacementMap key={out} in={last} in2="map" scale={radians * reach * 2} xChannelSelector="R" yChannelSelector="G" result={out} />
  );
  if (twist > 0.01) {
    // Várias torções pequenas em vez de uma grande: cada ponto segue a espiral, e não uma reta.
    const turns = Math.ceil(twist / 0.6);
    for (let i = 0; i < turns; i++) {
      steps.push(move(twist / turns, `t${i}`));
      last = `t${i}`;
    }
  }
  if (Math.abs(amount) > 0.004) {
    for (let i = 1; i <= 5; i++) {
      steps.push(move(amount / 2 ** i, `m${i}`));
      steps.push(<feComposite key={`b${i}`} in={last} in2={`m${i}`} operator="arithmetic" k2={0.5} k3={0.5} result={`b${i}`} />);
      last = `b${i}`;
    }
  }
  return (
    <>
      <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
        <filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={width} height={height} colorInterpolationFilters="sRGB">
          <feImage href={href} x={0} y={0} width={width} height={height} preserveAspectRatio="none" result="map" />
          {steps}
        </filter>
      </svg>
      <AbsoluteFill style={{ ...style, filter: steps.length ? `url(#${id})` : undefined }}>{children}</AbsoluteFill>
    </>
  );
};

/** Desfoque reto, com força exata em cada eixo (px de sigma). A área cresce para o rastro não morrer na borda. */
export const Streak: React.FC<{ x?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x = 0, y = 0, style, children }) => {
  const id = useId();
  const on = x > 0.6 || y > 0.6;
  return (
    <>
      <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} />
        </filter>
      </svg>
      <AbsoluteFill style={{ ...style, filter: on ? `url(#${id})` : undefined }}>{children}</AbsoluteFill>
    </>
  );
};
