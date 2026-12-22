import React from 'react';
import { AbsoluteFill } from 'remotion';
import { z } from 'zod';
import { alpha } from '../../scenes/base';
import type { SceneLayer, ScenesProps } from '../index';
import { voidColor } from './scenes';
import { clamp01, mix, smooth } from './strands';

export const explodeSchema = z.object({
  angle: z.number().min(-60).max(60).default(-36).describe('Quanto a câmera gira em volta das camadas, em graus (negativo = para o outro lado)'),
  gap: z.number().min(60).max(500).default(250).describe('Distância entre uma camada e a outra, em px'),
});

const CAMERA = 1500;
/** Distância entre as duas cenas: a próxima espera no fundo e a câmera vai até ela, passando pelas camadas da primeira. */
const TRAVEL = 2700;

/** Cartões recortados da própria tela (x, y, largura, altura em fração), para a cena que tem poucas camadas. */
const CUTS = [
  [0.05, 0.06, 0.9, 0.21],
  [0.05, 0.3, 0.9, 0.36],
  [0.05, 0.69, 0.43, 0.24],
  [0.52, 0.69, 0.43, 0.24],
] as const;
const DEPTHS = [1.7, 1, 2.3, 1.4];

type Plane = { key: string; level: number; node: React.ReactNode; cut?: readonly [number, number, number, number]; base?: boolean };

/** A primeira camada é a base; as outras flutuam por ordem. Com menos de três, a base também é recortada em cartões. */
const planesOf = (layers: SceneLayer[]): Plane[] => {
  const [base, ...rest] = layers;
  const cuts = layers.length < 3 ? CUTS.map((cut, i) => ({ key: `corte-${i}`, level: DEPTHS[i], node: base.node, cut })) : [];
  const top = cuts.length ? 3 : Math.min(1.9, 4 / Math.max(1, rest.length));
  // A profundidade total é parecida com poucas ou muitas camadas: poucas se afastam mais, muitas se apertam.
  const step = cuts.length ? 1 : Math.min(1.9, 4 / Math.max(1, rest.length));
  return [{ key: base.key, level: 0, node: base.node, base: true }, ...cuts, ...rest.map((l, i) => ({ key: l.key, level: top + i * step, node: l.node }))];
};

export const ExplodeLayers: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after, beforeLayers, afterLayers }) => {
  const { primary, accent, text, bg } = tokens.colors;
  const sides = [
    { id: 'antes', planes: planesOf(beforeLayers?.length ? beforeLayers : [{ key: 'tela', node: before }]) },
    { id: 'depois', planes: planesOf(afterLayers?.length ? afterLayers : [{ key: 'tela', node: after }]) },
  ];
  // A câmera recua, gira em volta das camadas e mergulha até a próxima cena, freando ao chegar.
  const go = clamp01((p - 0.3) / 0.5);
  const run = go < 0.5 ? 8 * go ** 4 : 1 - (-2 * go + 2) ** 4 / 2;
  const back = (smooth(p / 0.26) - smooth((p - 0.7) / 0.3)) * 900;
  const orbit = smooth(p / 0.3) * smooth((1 - p) / 0.3);
  const turn = props.angle * orbit * mix(1, -0.9, smooth((p - 0.32) / 0.36));
  const pitch = 14 * orbit;
  // O giro é em volta do meio do conjunto aberto, não da base: assim a camada da frente não sai da tela.
  const along = run * TRAVEL - 1.7 * props.gap * orbit;

  const planes = sides.flatMap(({ id, planes: list }, side) =>
    list.map((plane) => {
      const rank = plane.level / 5;
      // Antes: solta de cima para baixo. Depois: encaixa do fundo para a frente, passando um pouco do lugar.
      const u = side === 0 ? clamp01((p - 0.03 - (1 - rank) * 0.08) / 0.32) : clamp01((0.99 - p - (1 - rank) * 0.1) / 0.34);
      // Passa um pouco do lugar ao abrir. Nunca fica negativo: a camada iria para trás da base e sumiria.
      const apart = smooth(u) + 0.08 * Math.sin(Math.PI * clamp01((u - 0.55) / 0.45));
      const z = (side ? -TRAVEL : 0) + plane.level * props.gap * apart;
      const near = z + along - back;
      const seen = (1 - smooth((near - 380) / 480)) * (side ? smooth((p - 0.2) / 0.12) : 1);
      if (seen <= 0) return null;
      const blur = Math.min(18, Math.max(0, near - 330) / 26);
      const frame = clamp01(apart * 1.6);
      const place: React.CSSProperties = plane.cut
        ? { left: plane.cut[0] * width, top: plane.cut[1] * height, width: plane.cut[2] * width, height: plane.cut[3] * height, borderRadius: 40, overflow: 'hidden' }
        : plane.base
          ? { left: 0, top: 0, width, height, borderRadius: 56 * frame, overflow: 'hidden', background: bg }
          : { left: 0, top: 0, width, height };
      const solid = plane.cut || plane.base;
      return (
        <div
          key={`${id}-${plane.key}`}
          style={{
            position: 'absolute',
            ...place,
            opacity: seen * (plane.cut ? smooth(u / 0.12) : 1),
            transform: `translateZ(${z}px)`,
            transformOrigin: '0 0',
            boxShadow: solid && frame ? `0 ${50 * frame}px ${90 * frame}px rgba(0,0,0,${0.6 * frame}), 0 0 0 ${3 * frame}px ${alpha('#FFFFFF', 0.3 * frame)}` : undefined,
            filter: [blur > 0.5 ? `blur(${blur}px)` : '', !solid && frame > 0.01 ? `drop-shadow(0 ${36 * frame}px ${28 * frame}px rgba(0,0,0,${0.6 * frame}))` : ''].join(' ').trim() || undefined,
          }}
        >
          <div style={{ position: 'absolute', left: -(plane.cut?.[0] ?? 0) * width, top: -(plane.cut?.[1] ?? 0) * height, width, height }}>{plane.node}</div>
          {/* A base escurece quando os cartões saem dela: o que ficou é a marca do que estava ali. */}
          {plane.base ? <AbsoluteFill style={{ background: voidColor(tokens), opacity: frame * (list.some((x) => x.cut) ? 0.72 : 0.28) }} /> : null}
          {!solid && frame > 0.01 ? (
            <div style={{ position: 'absolute', inset: 18, borderRadius: 48, border: `3px solid ${alpha('#FFFFFF', 0.34 * frame)}`, background: `linear-gradient(120deg, ${alpha('#FFFFFF', 0.09 * frame)}, transparent 40%)` }} />
          ) : null}
        </div>
      );
    }),
  );
  return (
    <AbsoluteFill style={{ background: voidColor(tokens), overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: orbit * 0.75, background: `radial-gradient(ellipse 90% 55% at ${50 + turn}% 55%, ${alpha(accent, 0.55)}, ${alpha(primary, 0.5)} 35%, transparent 75%)` }} />
      <AbsoluteFill style={{ perspective: CAMERA, perspectiveOrigin: '50% 50%' }}>
        <AbsoluteFill style={{ transformStyle: 'preserve-3d', transform: `translateZ(${-back}px) rotateX(${pitch}deg) rotateY(${turn}deg) translateZ(${along}px)`, color: text }}>{planes}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
