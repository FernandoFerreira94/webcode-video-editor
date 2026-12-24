import React from 'react';

/** Pedaço de vidro em px, dentro da caixa do elemento. `r` é o raio da quina. */
export type Drop = { x: number; y: number; w: number; h: number; r: number };

export type LiquidLook = {
  /** Largura da borda curva, em px: até onde o vidro entorta o que está atrás. */
  depth?: number;
  /** Quanto a borda entorta, em px. Negativo aumenta o que está atrás, como lupa. */
  bend?: number;
  /** Separação das cores na borda (0 = nenhuma, 0.3 = arco-íris forte). */
  prism?: number;
  /** Desfoque do que está atrás, em px. */
  frost?: number;
  /** Alisa o serrilhado que a deformação deixa em letras, em px. Para lupa sobre texto; 0 = não mexe. */
  smooth?: number;
  /** Quanto as gotas vizinhas se fundem, em px. 0 = não se tocam. */
  goo?: number;
  /** Força da luz na borda (0 a 1). */
  shine?: number;
  /** Sombra que o vidro faz no fundo (0 a 1). */
  shadow?: number;
  /** Cor misturada ao vidro, em #RRGGBB, e quanto dela entra (0 a 1). */
  tint?: string;
  tintAmount?: number;
};

/** Quina redonda feita de faixas retas: o filtro só sabe desenhar retângulos. O desfoque da borda alisa os degraus. */
const STEP_PX = 7;
export const dropStrips = ({ x, y, w, h, r }: Drop): { x: number; y: number; w: number; h: number }[] => {
  const radius = Math.min(r, w / 2, h / 2);
  if (w <= 0 || h <= 0) return [];
  const steps = Math.min(36, Math.max(4, Math.round((radius * Math.PI) / 2 / STEP_PX)));
  const strips = [{ x, y: y + radius, w, h: h - radius * 2 }];
  for (let i = 0; i < steps; i++) {
    // Faixas por ângulo, e não por altura: perto do topo a curva corre deitada e faixas iguais fariam degraus longos.
    const cutAt = (k: number) => radius * (1 - Math.cos(((k / steps) * Math.PI) / 2));
    const [a, b] = [cutAt(i), cutAt(i + 1)];
    const up = radius - (a + b) / 2;
    const cut = radius - Math.sqrt(Math.max(0, radius * radius - up * up));
    strips.push({ x: x + cut, y: y + a, w: w - cut * 2, h: b - a }, { x: x + cut, y: y + h - b, w: w - cut * 2, h: b - a });
  }
  return strips.filter((s) => s.w > 0 && s.h > 0);
};

const CHANNELS = [
  ['r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 1],
  ['g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 0],
  ['b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', -1],
] as const;

/**
 * Vidro líquido: entorta de verdade o que está atrás do elemento.
 *
 * Use com `backdropFilter: url(#id)`. A forma do vidro nasce dentro do próprio filtro, de retângulos desfocados, e a
 * inclinação da borda sai da diferença entre duas cópias deslocadas dela. Não há `feImage`: ele carrega fora de hora
 * e o quadro sairia sem vidro no MP4.
 */
export const LiquidFilter: React.FC<{ id: string; width: number; height: number; drops: Drop[] } & LiquidLook> = ({
  id,
  width,
  height,
  drops,
  depth = 46,
  bend = 90,
  prism = 0.12,
  frost = 2,
  smooth = 0,
  goo = 0,
  shine = 0.9,
  shadow = 0.3,
  tint = '#FFFFFF',
  tintAmount = 0.08,
}) => {
  const strips = drops.flatMap(dropStrips);
  const step = Math.max(2, depth * 0.35);
  // A diferença entre as duas cópias chega a uns 0,5 na borda: a escala compensa para `bend` ser em px.
  const scale = bend * 2;
  const smoothing = Math.max(goo, 5);
  const steep = smoothing * 1.9;
  // Sem a região escrita, cada etapa herda a caixa das faixas e corta a sombra e a inclinação da borda.
  const all = { x: 0, y: 0, width, height };
  return (
    <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
      <filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={0} y={0} width={width} height={height} colorInterpolationFilters="sRGB">
        {strips.map((s, i) => (
          <feFlood key={i} floodColor="#fff" x={s.x} y={s.y} width={s.w} height={s.h + 0.5} result={`s${i}`} />
        ))}
        <feMerge {...all} result="blocks">{strips.map((_, i) => <feMergeNode key={i} in={`s${i}`} />)}</feMerge>
        <feGaussianBlur {...all} in="blocks" stdDeviation={smoothing} />
        <feColorMatrix {...all} values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${steep} ${-steep / 2 + 0.5}`} result="shape" />

        {/* Inclinação da borda em R (x) e G (y); 0,5 = plano. */}
        <feGaussianBlur {...all} in="shape" stdDeviation={depth * 0.42} result="dome" />
        <feOffset {...all} in="dome" dx={step} result="dl" />
        <feOffset {...all} in="dome" dx={-step} result="dr" />
        <feOffset {...all} in="dome" dy={step} result="dt" />
        <feOffset {...all} in="dome" dy={-step} result="db" />
        <feColorMatrix {...all} in="dl" values="0 0 0 1 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="r1" />
        <feColorMatrix {...all} in="dt" values="0 0 0 0 0  0 0 0 1 0  0 0 0 0 0  0 0 0 0 1" result="g1" />
        <feColorMatrix {...all} in="dr" values="0 0 0 -1 1  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="r2" />
        <feColorMatrix {...all} in="db" values="0 0 0 0 0  0 0 0 -1 1  0 0 0 0 0  0 0 0 0 1" result="g2" />
        <feComposite {...all} in="r1" in2="g1" operator="arithmetic" k2={1} k3={1} result="m1" />
        <feComposite {...all} in="r2" in2="g2" operator="arithmetic" k2={1} k3={1} result="m2" />
        <feComposite {...all} in="m1" in2="m2" operator="arithmetic" k2={0.5} k3={0.5} result="slope" />

        <feGaussianBlur {...all} in="SourceGraphic" stdDeviation={frost} result="behind" />
        {CHANNELS.map(([c, matrix, side]) => (
          <React.Fragment key={c}>
            <feDisplacementMap {...all} in="behind" in2="slope" scale={scale * (1 + side * prism)} xChannelSelector="R" yChannelSelector="G" />
            <feColorMatrix {...all} values={matrix} result={c} />
          </React.Fragment>
        ))}
        <feComposite {...all} in="r" in2="g" operator="arithmetic" k2={1} k3={1} result="rg" />
        <feComposite {...all} in="rg" in2="b" operator="arithmetic" k2={1} k3={1} />
        {smooth > 0 ? <feGaussianBlur {...all} stdDeviation={smooth} /> : null}
        <feColorMatrix {...all} type="saturate" values="1.35" result="bent" />
        <feFlood {...all} floodColor={tint} floodOpacity={tintAmount} result="tint" />
        <feMerge {...all} result="body">
          <feMergeNode in="bent" />
          <feMergeNode in="tint" />
        </feMerge>
        <feComposite {...all} in="body" in2="shape" operator="in" result="glass" />

        {/* Filete de luz: forte onde a borda olha para cima e à esquerda, fraco do lado oposto. */}
        <feMorphology {...all} in="shape" operator="erode" radius={2.2} result="inner" />
        <feComposite {...all} in="shape" in2="inner" operator="out" result="rim" />
        <feColorMatrix {...all} in="slope" values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2.6 -3.4 0 0 ${3 + 0.1}`} result="lit" />
        <feColorMatrix {...all} in="slope" values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.9 2.4 0 0 ${-2.15 + 0.05}`} result="back" />
        <feMerge {...all} result="lights">
          <feMergeNode in="lit" />
          <feMergeNode in="back" />
        </feMerge>
        <feComposite {...all} in="lights" in2="rim" operator="in" result="edge" />
        {/* Brilho largo e macio por dentro da borda, para o vidro ter corpo. */}
        <feComposite {...all} in="lights" in2="shape" operator="in" result="glowIn" />
        <feColorMatrix {...all} in="glowIn" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${0.3 * shine} 0`} result="glow" />
        <feColorMatrix {...all} in="edge" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${shine} 0`} result="fillet" />

        {/* Borda escura por dentro: sem ela o vidro some em cima de fundo branco. */}
        <feGaussianBlur {...all} in="shape" stdDeviation={9} result="soft" />
        <feColorMatrix {...all} in="soft" values="0 0 0 0 0.03  0 0 0 0 0.04  0 0 0 0 0.09  0 0 0 -0.62 0.6" />
        <feComposite {...all} in2="shape" operator="in" result="wall" />

        <feGaussianBlur {...all} in="shape" stdDeviation={26} />
        <feOffset {...all} dy={22} />
        <feColorMatrix {...all} values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${shadow} 0`} result="under" />
        <feComposite {...all} in="under" in2="shape" operator="out" result="cast" />
        <feMerge {...all}>
          <feMergeNode in="cast" />
          <feMergeNode in="glass" />
          <feMergeNode in="wall" />
          <feMergeNode in="glow" />
          <feMergeNode in="fillet" />
        </feMerge>
      </filter>
    </svg>
  );
};
