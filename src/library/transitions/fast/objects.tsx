import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { ScenesProps } from '../index';
import { Streak } from './lens';
import { clamp, coverTilt, jellyBulge, lerp, phonePath, sigma, smear, smooth, travel } from './motion';
import { Backdrop, Edge, Face, Glint, Shade } from './parts';

const FRAMES = 18;
const solid = { transformStyle: 'preserve-3d' } as const;
const rad = (deg: number) => (deg * Math.PI) / 180;

const LENSES = [
  [0, 0],
  [0, 1],
  [1, 0.5],
];

/** A cena vira a tela de um celular; o aparelho gira por inteiro e a tela nova avança até encher o vídeo. */
export const Phone: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = 24, before, after }) => {
  const lying = (props.turn ?? 'deitar') === 'deitar';
  const { pull: k, spin: deg, tumble, camera: roll } = phonePath(p, lying);
  const bezel = width * 0.034;
  const radius = width * 0.13 * smooth(k, 0, 0.35);
  const thick = width * 0.085;
  const depth = height * 1.35;
  const lit = Math.cos(rad(deg));
  const rush = sigma(rad(smear((x) => phonePath(x, lying).spin, p, frames)) * width * 0.16);
  // Passa um fio do tamanho da tela e assenta: a chegada tem peso sem mostrar a borda.
  const scale = lerp(1, lying ? 0.5 : 0.62, k) + 0.035 * Math.sin(clamp((p - 0.84) / 0.16) * Math.PI);
  const body = tokens.colors[(props.color ?? 'primary') as 'primary'] ?? tokens.colors.primary;
  const eye = width * 0.165;
  return (
    <>
      <Backdrop tokens={tokens} roll={roll} />
      {/* Sombra no chão: segue a largura aparente do aparelho. */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: width * 0.62,
          height: height * 0.5,
          borderRadius: '50%',
          background: 'rgba(0,0,0,.55)',
          filter: 'blur(70px)',
          opacity: k,
          transform: `translate(-50%, -38%) rotate(${tumble + roll}deg) scaleX(${0.45 + 0.55 * Math.abs(lit)})`,
        }}
      />
      <Streak x={rush} y={rush * Math.abs(Math.sin(rad(tumble + roll)))}>
        <AbsoluteFill style={{ perspective: depth, transform: `rotate(${roll}deg) scale(${scale})` }}>
          <AbsoluteFill style={{ ...solid, transform: `translateZ(${-thick / 2 - 1}px) rotateX(${10 * k}deg) rotateZ(${lying ? tumble : 7 * k}deg) rotateY(${deg}deg)` }}>
            <Edge thickness={thick} radius={radius} inset={bezel} color={body} slices={11} />
            {/* Moldura preta em volta da tela */}
            <div
              style={{
                position: 'absolute',
                inset: -bezel * 0.72,
                borderRadius: radius + bezel * 0.72,
                background: '#050507',
                transform: `translateZ(${thick / 2 + 0.5}px)`,
                backfaceVisibility: 'hidden',
              }}
            />
            {[before, after].map((node, i) => (
              <AbsoluteFill key={i} style={{ ...solid, visibility: i === (deg < 180 ? 0 : 1) ? undefined : 'hidden' }}>
                <Face radius={radius} transform={`translateZ(${thick / 2 + 1}px)`}>
                  {node}
                  <Shade amount={0.55 * (1 - Math.abs(lit)) * smooth(k, 0, 0.4)} />
                  <Glint at={i ? (deg - 270) / 90 : deg / 90} strength={0.42} />
                </Face>
              </AbsoluteFill>
            ))}
            {/* Costas: módulo das câmeras, para o giro ler como aparelho */}
            <div
              style={{
                position: 'absolute',
                inset: -bezel,
                borderRadius: radius + bezel,
                overflow: 'hidden',
                backfaceVisibility: 'hidden',
                transform: `rotateY(180deg) translateZ(${thick / 2 + 1}px)`,
                background: `linear-gradient(150deg, color-mix(in srgb, ${body}, #fff 34%), ${body} 42%, color-mix(in srgb, ${body}, #000 42%))`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: width * 0.07,
                  top: width * 0.07,
                  width: width * 0.46,
                  height: width * 0.46,
                  borderRadius: width * 0.12,
                  background: `color-mix(in srgb, ${body}, #000 26%)`,
                  boxShadow: 'inset 0 3px 0 rgba(255,255,255,.35)',
                }}
              >
                {LENSES.map(([x, y]) => (
                  <div
                    key={`${x}${y}`}
                    style={{
                      position: 'absolute',
                      left: width * (0.045 + x * 0.205),
                      top: width * (0.045 + y * 0.205),
                      width: eye,
                      height: eye,
                      borderRadius: '50%',
                      boxSizing: 'border-box',
                      background: 'radial-gradient(circle at 38% 34%, #5d6a86 0, #161a26 34%, #05060a 70%)',
                      border: `${width * 0.012}px solid rgba(255,255,255,.28)`,
                    }}
                  />
                ))}
              </div>
              <Glint at={(deg - 110) / 140} strength={0.45} />
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      </Streak>
    </>
  );
};

/** Placa grossa com uma cena de cada lado: a câmera recua, ela vira 180 graus e volta a encher a tela. */
export const Flip: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = FRAMES, before, after }) => {
  const vertical = props.axis === 'y';
  const turn = (x: number) => travel(x) * 180;
  const deg = turn(p);
  const pull = smooth(p, 0.02, 0.4) * (1 - smooth(p, 0.56, 0.86));
  const depth = height * 1.1;
  const half = (vertical ? height : width) / 2;
  const off = deg < 90 ? deg : deg - 180;
  const scale = lerp(coverTilt(clamp(off, -14, 14), half, depth), 0.74, pull);
  const thick = width * 0.07 * pull;
  const radius = tokens.radius * 2 * pull;
  const rush = sigma(rad(smear(turn, p, frames)) * half * 0.55 * Math.abs(Math.sin(rad(deg))));
  const spin = vertical ? 'rotateX' : 'rotateY';
  const lit = Math.abs(Math.cos(rad(deg)));
  return (
    <>
      <Backdrop tokens={tokens} />
      <div
        style={{
          position: 'absolute',
          inset: '14%',
          background: 'rgba(0,0,0,.5)',
          filter: 'blur(80px)',
          opacity: pull,
          transform: `translateY(6%) ${vertical ? 'scaleY' : 'scaleX'}(${0.2 + 0.8 * lit})`,
        }}
      />
      <Streak x={vertical ? 0 : rush} y={vertical ? rush : 0}>
        <AbsoluteFill style={{ perspective: depth, transform: `scale(${scale})` }}>
          <AbsoluteFill style={{ ...solid, transform: `translateZ(${-thick / 2 - 1}px) rotateZ(${-5 * pull}deg) ${spin}(${vertical ? deg : -deg}deg)` }}>
            <Edge thickness={thick} radius={radius} color={tokens.colors.primary} />
            <Face radius={radius} transform={`translateZ(${thick / 2 + 1}px)`}>
              {before}
              <Shade amount={0.6 * (1 - lit)} />
              <Glint at={deg / 80} />
            </Face>
            <Face radius={radius} transform={`${spin}(180deg) translateZ(${thick / 2 + 1}px)`}>
              {after}
              <Shade amount={0.6 * (1 - lit)} />
              <Glint at={(deg - 100) / 80} />
            </Face>
          </AbsoluteFill>
        </AbsoluteFill>
      </Streak>
    </>
  );
};

/** Cubo: as cenas são duas faces vizinhas e o conjunto gira 90 graus, com a luz passando de uma para a outra. */
export const Cube: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = FRAMES, before, after }) => {
  const dir = props.direction ?? 'left';
  const vertical = dir === 'up' || dir === 'down';
  const sign = dir === 'left' || dir === 'up' ? 1 : -1;
  const turn = (x: number) => travel(x) * 90;
  const deg = turn(p);
  const half = (vertical ? height : width) / 2;
  const depth = height * 0.95;
  const pull = smooth(p, 0, 0.42) * (1 - smooth(p, 0.55, 0.88));
  const off = deg < 45 ? deg : deg - 90;
  const scale = lerp(coverTilt(clamp(off, -8, 8), half, depth), vertical ? 0.66 : 0.8, pull);
  const rush = sigma(rad(smear(turn, p, frames)) * half * (vertical ? 0.5 : 0.8));
  const rot = (a: number) => (vertical ? `rotateX(${-a}deg)` : `rotateY(${a}deg)`);
  const face = (at: number, node: React.ReactNode) => {
    const away = Math.abs(at - deg) / 90;
    // A quina que divide as duas faces fica clara; a sombra cresce para o lado que se afasta.
    const shadow = vertical ? (at > deg === sign > 0 ? '0deg' : '180deg') : at > deg === sign > 0 ? '270deg' : '90deg';
    return (
      <Face transform={`${rot(sign * at)} translateZ(${half}px)`}>
        {node}
        <Shade amount={0.72 * Math.pow(away, 1.2)} from={shadow} />
        <Glint at={at ? 1.35 - away * 1.35 : away * 1.35} strength={0.3} />
      </Face>
    );
  };
  return (
    <>
      <Backdrop tokens={tokens} />
      <Streak x={vertical ? 0 : rush} y={vertical ? rush : 0}>
        <AbsoluteFill style={{ perspective: depth, transform: `scale(${scale}) rotate(${-3 * sign * pull}deg)` }}>
          <AbsoluteFill style={{ ...solid, transform: `translateZ(${-half}px) ${rot(-sign * deg)}` }}>
            {face(0, before)}
            {face(90, after)}
          </AbsoluteFill>
        </AbsoluteFill>
      </Streak>
    </>
  );
};

/** A cena de antes é uma porta de duas folhas: abre para dentro e a câmera passa por ela. */
export const Door: React.FC<ScenesProps> = ({ p, tokens, width, height, frames = FRAMES, before, after }) => {
  const swing = (x: number) => Math.min(1, travel(x) * 1.1) * 90;
  const deg = swing(p);
  const go = travel(p);
  const depth = height * 0.6;
  const rush = sigma(rad(smear(swing, p, frames)) * width * 0.22);
  const leaf = (left: boolean) => (
    <div
      style={{
        position: 'absolute',
        top: 0,
        height,
        left: left ? 0 : width / 2,
        width: width / 2,
        overflow: 'hidden',
        transformOrigin: left ? '0% 50%' : '100% 50%',
        transform: `rotateY(${left ? deg : -deg}deg)`,
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: left ? 0 : -width / 2, width, height }}>{before}</div>
      <Shade amount={0.75 * Math.sin(rad(Math.min(90, deg)))} from={left ? '270deg' : '90deg'} />
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: 8,
          [left ? 'right' : 'left']: 0,
          background: tokens.colors.accent,
          boxShadow: `0 0 40px 6px ${tokens.colors.accent}`,
          opacity: smooth(p, 0.16, 0.36),
        }}
      />
    </div>
  );
  return (
    <>
      <Backdrop tokens={tokens} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.16 * Math.max(0, 1 - go) + 1.5 * Math.max(0, go - 1)})` }}>
        {after}
        <Shade amount={0.7 * (1 - smooth(p, 0.25, 0.62))} />
      </AbsoluteFill>
      <Streak x={rush} style={{ opacity: deg < 89.5 ? 1 : 0 }}>
        <AbsoluteFill style={{ perspective: depth, transform: `scale(${1 + 0.35 * go * go})` }}>
          {leaf(true)}
          {leaf(false)}
        </AbsoluteFill>
      </Streak>
    </>
  );
};

/** A cena recua como carta na mesa; duas cartas na cor da marca passam e a nova cai por cima com peso. */
export const Stack: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = FRAMES, before, after }) => {
  const dir = props.direction === 'down' ? -1 : 1;
  const back = smooth(p, 0, 0.55);
  const card = (lead: number, tilt: number, node: React.ReactNode, last = false) => {
    const y = (x: number) => Math.min(1, travel(clamp(x + lead)));
    const open = 1 - y(p);
    // A batida vira escala, e não sobra de posição: assim a carta nunca descobre a borda da tela.
    const hit = last ? Math.max(0, travel(p) - 1) * 1.6 : 0;
    const flat = smooth(open, 0, 0.35);
    return (
      <Streak y={sigma(smear(y, p, frames) * height)} style={{ transform: `translateY(${dir * open * height * 1.12}px)` }}>
        <AbsoluteFill
          style={{
            overflow: 'hidden',
            transform: `scale(${lerp(1, 0.9, flat) + hit}) rotate(${tilt * flat}deg)`,
            borderRadius: tokens.radius * 2.4 * flat,
            boxShadow: `0 0 120px rgba(0,0,0,${0.6 * smooth(p, 0.05, 0.25)})`,
          }}
        >
          {node}
        </AbsoluteFill>
      </Streak>
    );
  };
  return (
    <>
      <Backdrop tokens={tokens} />
      <AbsoluteFill style={{ perspective: height }}>
        <AbsoluteFill
          style={{
            overflow: 'hidden',
            transformOrigin: dir > 0 ? '50% 0%' : '50% 100%',
            transform: `translateY(${dir * back * height * 0.05}px) scale(${1 - 0.16 * back}) rotateX(${-dir * 9 * back}deg)`,
            borderRadius: tokens.radius * 2.4 * smooth(back, 0, 0.3),
          }}
        >
          {before}
          <Shade amount={0.6 * back} />
        </AbsoluteFill>
      </AbsoluteFill>
      {card(0.13, -7, <AbsoluteFill style={{ background: tokens.colors.accent }} />)}
      {card(0.065, 5, <AbsoluteFill style={{ background: tokens.colors.primary }} />)}
      {card(0, -4, after, true)}
    </>
  );
};

/** A cena nova sobe como gelatina: a borda incha com a velocidade, empurra a antiga e quica ao chegar. */
export const Jelly: React.FC<ScenesProps> = ({ p, props, tokens, width, height, frames = FRAMES, before, after }) => {
  const dir = props.direction === 'down' ? -1 : 1;
  const d = travel(p);
  const speed = smear(travel, p, frames);
  const bulge = jellyBulge(p) * height;
  const front = (lead: number) => {
    const y = height * (1 - Math.min(1.2, travel(clamp(p + lead)) * 1.22));
    return `path('M0 ${y + bulge * 0.5} Q${width / 2} ${y - bulge * 1.5} ${width} ${y + bulge * 0.5} V${height * 2} H0 Z')`;
  };
  // Estica no caminho e achata na chegada; as duas escalas nunca ficam abaixo de 1, para cobrir a tela.
  const squash = p < 0.5 ? 0 : 0.16 * Math.exp(-6 * (p - 0.5)) * Math.sin(16 * (p - 0.5)) * (1 - smooth(p, 0.8, 1));
  const mirror = dir < 0 ? 'scaleY(-1)' : undefined;
  const layer = (lead: number, node: React.ReactNode) => (
    <AbsoluteFill style={{ transform: mirror }}>
      <AbsoluteFill style={{ clipPath: front(lead) }}>
        <AbsoluteFill style={{ transform: mirror }}>{node}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
  return (
    <>
      <Streak y={sigma(speed * height * 0.5)}>
        <AbsoluteFill style={{ transformOrigin: dir > 0 ? '50% 0%' : '50% 100%', transform: `translateY(${-dir * d * height * 0.35}px) scaleY(${1 + d * 0.5})` }}>
          {before}
        </AbsoluteFill>
      </Streak>
      {layer(0.06, <AbsoluteFill style={{ background: tokens.colors.accent }} />)}
      {layer(0.03, <AbsoluteFill style={{ background: tokens.colors.primary }} />)}
      {layer(
        0,
        <Streak y={sigma(speed * height * 0.4)}>
          <AbsoluteFill
            style={{
              transformOrigin: dir > 0 ? '50% 100%' : '50% 0%',
              transform: `translateY(${dir * Math.max(0, 1 - d) * height * 0.5}px) scale(${1 + Math.max(0, squash)}, ${1 + Math.max(0, -squash) + Math.max(0, 1 - d) * 1.2})`,
            }}
          >
            {after}
          </AbsoluteFill>
        </Streak>,
      )}
    </>
  );
};
