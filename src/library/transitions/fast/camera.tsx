import React from 'react';
import { AbsoluteFill } from 'remotion';
import { coverRotate } from '../../core/motion-blur';
import type { ScenesProps } from '../index';
import { Lens, Streak } from './lens';
import { clamp, divePath, lerp, sigma, smear, smooth, travel } from './motion';

const FRAMES = 16;
const DIR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;
/** As duas cenas lado a lado; a câmera dispara de uma para a outra, passa um pouco e assenta. */
export const Whip: React.FC<ScenesProps> = ({ p, props, width, height, frames = FRAMES, before, after }) => {
  const [dx, dy] = DIR[(props.direction ?? 'left') as 'left'];
  const size = dx ? width : height;
  const d = travel(p);
  const rush = smear(travel, p, frames);
  const blur = sigma(rush * size);
  // O zoom cobre a sobra depois do ponto e a borda do rastro.
  const scale = 1 + 0.1 * Math.min(1, rush * 8) + 2 * Math.max(0, d - 1);
  const panel = (at: number): React.CSSProperties => ({ transform: `translate(${dx * (d - at) * width}px, ${dy * (d - at) * height}px)` });
  return (
    <Streak x={dx ? blur : 0} y={dy ? blur : 0}>
      <AbsoluteFill style={{ transform: `scale(${scale}) rotate(${(dx || dy) * rush * 9}deg)` }}>
        <AbsoluteFill style={panel(0)}>{before}</AbsoluteFill>
        <AbsoluteFill style={panel(1)}>{after}</AbsoluteFill>
      </AbsoluteFill>
    </Streak>
  );
};

/** A câmera rola 90 graus sobre o próprio eixo e a cena nova chega já no mesmo giro. */
export const Roll: React.FC<ScenesProps> = ({ p, props, width, height, frames = FRAMES, before, after }) => {
  const dir = props.direction === 'left' ? -1 : 1;
  const turn = (x: number) => travel(x) * 90 * dir;
  const deg = turn(p);
  const blur = (smear(turn, p, frames) * Math.PI) / 180;
  const push = 1 + 0.3 * Math.min(1, Math.abs(blur) * 3);
  const side = (angle: number, node: React.ReactNode, opacity: number) => (
    <AbsoluteFill style={{ transform: `rotate(${angle}deg) scale(${coverRotate(angle, width, height) * push})`, opacity }}>
      <Lens field="spin" amount={blur} width={width} height={height}>
        {node}
      </Lens>
    </AbsoluteFill>
  );
  // Troca seca no pico da velocidade: o rastro esconde, e misturar as duas daria um rosto por cima do outro.
  return (
    <>
      {side(deg, before, p < 0.5 ? 1 : 0)}
      {side(deg - 90 * dir, after, p < 0.5 ? 0 : 1)}
    </>
  );
};

/** A câmera atravessa a cena: no foco nasce uma bolinha com a próxima, que cresce, vira a tela e a enche. */
export const Dive: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = FRAMES, before, after }) => {
  const focus: [number, number] = [props.focusX ?? 0.5, props.focusY ?? 0.45];
  const { outer, inner, open, square } = divePath(p);
  const rush = (f: (x: number) => number) => smear((x) => Math.log(f(x)), p, frames);
  const [fx, fy] = [focus[0] * width, focus[1] * height];
  // O foco vai para o meio da tela conforme a cena nova cresce.
  const k = clamp((inner - 0.2) / 0.8);
  const [cx, cy] = [lerp(fx, width / 2, k), lerp(fy, height / 2, k)];
  // Medidas dentro da cena nova, antes da escala: o recorte nunca passa da borda dela.
  const w = width * open;
  const h = lerp(w, height, square);
  const radius = (w / 2) * (1 - square);
  const rim = 1 - smooth(p, 0.5, 0.64);
  return (
    <>
      <AbsoluteFill style={{ transform: `translate(${cx - fx}px, ${cy - fy}px) scale(${outer})`, transformOrigin: `${fx}px ${fy}px` }}>
        <Lens field="zoom" amount={rush((x) => divePath(x).outer)} width={width} height={height} focus={focus}>
          {before}
        </Lens>
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${cx - width / 2}px, ${cy - height / 2}px) scale(${inner})`, opacity: open > 0 ? 1 : 0 }}>
        <div
          style={{
            position: 'absolute',
            left: (width - w) / 2,
            top: (height - h) / 2,
            width: w,
            height: h,
            borderRadius: radius,
            boxShadow: `0 0 ${width * 0.3}px ${width * 0.05}px ${tokens.colors.accent}, 0 0 0 ${width * 0.018}px ${tokens.colors.accent}`,
            opacity: rim,
          }}
        />
        <AbsoluteFill style={{ clipPath: `inset(${(height - h) / 2}px ${(width - w) / 2}px round ${radius}px)` }}>
          <Lens field="zoom" amount={rush((x) => divePath(x).inner)} width={width} height={height}>
            {after}
          </Lens>
          {/* Fundo do túnel: a borda da abertura fica na sombra enquanto a cena está longe. */}
          <div
            style={{
              position: 'absolute',
              left: (width - w) / 2,
              top: (height - h) / 2,
              width: w,
              height: h,
              borderRadius: radius,
              boxShadow: `inset 0 0 ${width * 0.22}px ${width * 0.03}px rgba(0,0,0,.65)`,
              opacity: rim,
            }}
          />
        </AbsoluteFill>
      </AbsoluteFill>
    </>
  );
};

/** A cena é torcida para dentro como água no ralo; a nova sai da mesma torção e desenrola. */
export const Swirl: React.FC<ScenesProps> = ({ p, props, width, height, frames = FRAMES, before, after }) => {
  const force = (props.turns ?? 0.8) * Math.PI * 2 * (props.direction === 'left' ? -1 : 1);
  const twist = (x: number) => travel(x) * force;
  const amount = smear(twist, p, frames);
  const mid = Math.min(1, Math.abs(amount) * 1.2);
  // Torção fraca serrilha linha reta sem dar para notar o giro: nas pontas quem se move é só a rotação.
  const grip = smooth(p, 0.1, 0.28) * (1 - smooth(p, 0.62, 0.82));
  const side = (bend: number, node: React.ReactNode, opacity: number) => (
    <Lens
      field="twirl"
      bend={-bend * grip}
      amount={-amount}
      width={width}
      height={height}
      style={{ opacity, transform: `rotate(${bend * 4}deg) scale(${coverRotate(bend * 4, width, height) + 0.12 * mid})` }}
    >
      {node}
    </Lens>
  );
  return (
    <>
      {side(twist(p), before, p < 0.5 ? 1 : 0)}
      {side(twist(p) - force, after, p < 0.5 ? 0 : 1)}
    </>
  );
};
