import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { z } from 'zod';
import { program } from '../../core/gl';
import type { StyleTokens } from '../../core/tokens';
import type { ScenesProps } from '../index';
import { blockTriangles, FLOATS } from './blocks';
import { elasticStrands, genieStrands, mix, smearStrands, smooth, spaghettiStrands } from './strands';
import { StrandWarp } from './StrandWarp';
import { WarpLayer, type FieldDraw } from './WarpLayer';

/** Fundo de onde a tela foi arrancada: quase preto com um toque da cor da marca, mesmo nos estilos claros. */
export const voidColor = (tokens: StyleTokens) => `color-mix(in srgb, ${tokens.colors.primary} 9%, #040307)`;

/** "#RRGGBB" → três números de 0 a 1 para o shader. Outro formato de cor vira branco. */
const rgb = (hex: string): [number, number, number] => {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xffffff;
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/* ------------------------------------------------------------ espaguete */

export const spaghettiSchema = z.object({
  x: z.number().min(0).max(1).default(0.5).describe('Onde fica o buraco, na horizontal (0 a 1)'),
  y: z.number().min(0).max(1).default(0.46).describe('Onde fica o buraco, na vertical (0 a 1)'),
  strands: z.number().min(20).max(200).default(90).describe('Quantos fios (20 = tiras largas, 200 = fios de cabelo)'),
  twist: z.number().min(-2).max(2).default(0.9).describe('Quanto os fios enrolam ao cair (0 = reto, negativo = para o outro lado)'),
});

/** Parte da transição em que cada cena existe; as duas se cruzam um instante dentro do buraco. */
const LIFE = 0.61;

export const Spaghetti: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after }) => {
  const { primary, accent } = tokens.colors;
  const origin = [props.x * width, props.y * height] as const;
  const radius = Math.hypot(Math.max(origin[0], width - origin[0]), Math.max(origin[1], height - origin[1])) + 2;
  const pull = smooth((p - 0.05) / 0.3) * smooth((0.95 - p) / 0.3);
  const size = Math.min(width, height);
  const disc = (d: number): React.CSSProperties => ({ position: 'absolute', left: origin[0] - d / 2, top: origin[1] - d / 2, width: d, height: d, borderRadius: '50%' });
  const scene = (q: number, turn: number, node: React.ReactNode) =>
    q < 1 ? (
      <StrandWarp
        strands={spaghettiStrands(q, Math.round(props.strands), radius, props.twist * turn)}
        length={radius}
        across={Math.PI * 2}
        origin={origin}
        width={width}
        height={height}
        glow={{ rgb: rgb(accent), size: size * 0.13 }}
      >
        {node}
      </StrandWarp>
    ) : null;
  return (
    <AbsoluteFill style={{ background: voidColor(tokens), overflow: 'hidden' }}>
      <div style={{ ...disc(size * 1.8), opacity: pull * 0.5, background: `radial-gradient(circle, ${accent} 0%, ${primary} 12%, color-mix(in srgb, ${primary} 25%, transparent) 26%, transparent 62%)` }} />
      {scene((1 - p) / LIFE, -1, after)}
      {scene(p / LIFE, 1, before)}
      <div style={{ ...disc(size * 0.15 * pull), background: '#020103', boxShadow: `0 0 ${8 * pull}px ${3 * pull}px #fff, 0 0 ${50 * pull}px ${14 * pull}px ${accent}, 0 0 ${130 * pull}px ${40 * pull}px ${primary}` }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- fios elásticos */

export const elasticSchema = z.object({
  direction: z.enum(['up', 'down', 'left', 'right']).default('up'),
  strands: z.number().min(6).max(80).default(26).describe('Quantos fios (6 = tiras largas, 80 = fios finos)'),
  strength: z.number().min(0.3).max(1.6).default(1).describe('Quanto o fio estica antes de soltar (1 = normal)'),
});

export const ElasticStrands: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after }) => {
  const sideways = props.direction === 'left' || props.direction === 'right';
  const [length, across] = sideways ? [width, height] : [height, width];
  const strands = elasticStrands(p, Math.round(props.strands), length, across, props.strength);
  const band = { strands, length, across, width, height, along: sideways ? ('x' as const) : ('y' as const), flip: props.direction === 'down' || props.direction === 'right' };
  const tension = Math.sin(Math.PI * p);
  return (
    <AbsoluteFill style={{ background: voidColor(tokens) }}>
      <AbsoluteFill style={{ opacity: tension * 0.8, background: `linear-gradient(${sideways ? 0 : 90}deg, transparent, ${tokens.colors.primary} 35%, ${tokens.colors.accent} 50%, ${tokens.colors.primary} 65%, transparent)` }} />
      <StrandWarp {...band} start={length}>{after}</StrandWarp>
      <StrandWarp {...band}>{before}</StrandWarp>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------- pixels esticados */

export const smearSchema = z.object({
  direction: z.enum(['left', 'right', 'up', 'down']).default('right').describe('Para onde a varredura corre'),
  strength: z.number().min(0.3).max(1.6).default(1).describe('Comprimento do rastro (1 = quase a tela toda)'),
});

export const PixelSmear: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after }) => {
  const sideways = props.direction === 'left' || props.direction === 'right';
  const [length, across] = sideways ? [width, height] : [height, width];
  const look = { length, across, width, height, along: sideways ? ('x' as const) : ('y' as const), flip: props.direction === 'left' || props.direction === 'up', gloss: 0.06 };
  const strands = (side: 'before' | 'after') => smearStrands(p, side, Math.round(across / 9), length, across, 0.95 * props.strength);
  return (
    <AbsoluteFill style={{ background: voidColor(tokens) }}>
      <StrandWarp {...look} strands={strands('after')}>{after}</StrandWarp>
      <StrandWarp {...look} strands={strands('before')}>{before}</StrandWarp>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- sucção (gênio) */

export const genieSchema = z.object({
  x: z.number().min(0).max(1).default(0.5).describe('Ponto que suga a tela, na horizontal (0 a 1)'),
  y: z.number().min(0.5).max(1).default(0.9).describe('Ponto que suga a tela, na vertical (0.5 a 1)'),
});

export const GenieSuck: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after }) => {
  const q = p / 0.86;
  const come = smooth((p - 0.3) / 0.7);
  const target = [props.x * width, props.y * height] as const;
  const glow = smooth(p / 0.25) * smooth((0.98 - p) / 0.16);
  const spot = (w: number, h: number): React.CSSProperties => ({ position: 'absolute', left: target[0] - w / 2, top: target[1] - h / 2, width: w, height: h, borderRadius: '50%' });
  return (
    <AbsoluteFill style={{ background: voidColor(tokens), overflow: 'hidden' }}>
      {/* A próxima cena vem do fundo, escura, e só assenta quando a anterior termina de escorrer. */}
      <AbsoluteFill style={{ transform: `scale(${mix(1.14, 1, come)})`, transformOrigin: `${props.x * 100}% ${props.y * 100}%` }}>{after}</AbsoluteFill>
      <AbsoluteFill style={{ background: voidColor(tokens), opacity: (1 - come) * 0.86 }} />
      <div style={{ ...spot(width * 0.8, width * 0.3), opacity: glow * 0.85, background: `radial-gradient(closest-side, ${tokens.colors.accent}, ${tokens.colors.primary} 30%, transparent)` }} />
      {q < 1 ? (
        <StrandWarp strands={genieStrands(q, 11, height, width, target[0], target[1])} length={height} across={width} width={width} height={height} gloss={0.75} glow={undefined}>
          {before}
        </StrandWarp>
      ) : null}
      <div style={{ ...spot(width * 0.16 * glow, width * 0.03 * glow), background: '#fff', boxShadow: `0 0 ${40 * glow}px ${14 * glow}px ${tokens.colors.accent}` }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------ blocos no espaço */

export const blocksSchema = z.object({
  cols: z.number().min(2).max(10).default(5).describe('Blocos por linha'),
  depth: z.number().min(100).max(1600).default(800).describe('Até onde os blocos se espalham para o fundo, em px'),
  color: z.enum(['primary', 'accent', 'surface']).default('primary').describe('Cor da lateral dos blocos'),
});

const BLOCK_VERTEX = `#version 300 es
in vec4 position; in vec2 source; in vec2 place; in vec3 look;
out vec2 vSource; out vec2 vPlace; flat out vec3 vLook;
void main(){ gl_Position = position; vSource = source; vPlace = place; vLook = look; }`;
const BLOCK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSource; in vec2 vPlace; flat in vec3 vLook;
uniform float show; uniform vec3 color; uniform vec2 size;
layout(location = 0) out vec4 field;
layout(location = 1) out vec4 light;
void main(){
  field = vec4(0.0); light = vec4(0.0);
  if (vLook.x > 1.5) {
    if (show < 0.5) light = vec4(color * (0.25 + 0.75 * vLook.y), 1.0);
    return;
  }
  if (abs(vLook.x - show) > 0.5) return;
  float loose = vLook.z;
  vec2 slope = max(fwidth(vPlace), 1e-5);
  vec2 rim = min(vPlace, 1.0 - vPlace) / slope;
  float edge = clamp(min(rim.x, rim.y) + 0.3, 0.0, 1.0);
  field = vec4(clamp(vSource, vec2(0.5), size - 0.5), mix(1.0, edge, loose), 1.0);
  // Quina clara de uns 3 px e sombra conforme a face vira.
  float bevel = (1.0 - smoothstep(1.0, 4.0, min(rim.x, rim.y))) * loose * 0.45;
  float dark = (1.0 - vLook.y) * 0.85 * loose;
  light = vec4(vec3(bevel), dark * (1.0 - bevel) + bevel);
}`;

export const SpaceBlocks: React.FC<ScenesProps> = ({ p, props, tokens, width, height, before, after }) => {
  const cols = Math.round(props.cols);
  const rows = Math.max(2, Math.round((cols * height) / width));
  const vertices = useMemo(() => blockTriangles(p, cols, rows, props.depth, width, height), [p, cols, rows, props.depth, width, height]);
  const draw =
    (show: 0 | 1): FieldDraw =>
    ({ gl, memo }) => {
      const prog = memo('space-blocks', (g) => program(g, BLOCK_VERTEX, BLOCK_FRAGMENT));
      const mesh = memo('space-blocks-mesh', (g) => ({ vao: g.createVertexArray(), buffer: g.createBuffer() }));
      gl.useProgram(prog);
      gl.bindVertexArray(mesh.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
      let offset = 0;
      for (const [name, n] of [['position', 4], ['source', 2], ['place', 2], ['look', 3]] as const) {
        const at = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, n, gl.FLOAT, false, FLOATS * 4, offset * 4);
        offset += n;
      }
      gl.uniform1f(gl.getUniformLocation(prog, 'show'), show);
      gl.uniform3f(gl.getUniformLocation(prog, 'color'), ...rgb(tokens.colors[props.color as 'primary'] ?? tokens.colors.primary));
      gl.uniform2f(gl.getUniformLocation(prog, 'size'), width, height);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / FLOATS);
      gl.bindVertexArray(null);
    };
  const glow = Math.sin(Math.PI * p);
  return (
    <AbsoluteFill style={{ background: voidColor(tokens) }}>
      <AbsoluteFill style={{ opacity: glow * 0.7, background: `radial-gradient(ellipse 80% 50% at 50% 50%, ${tokens.colors.accent}, ${tokens.colors.primary} 30%, transparent 75%)` }} />
      <WarpLayer width={width} height={height} draw={draw(1)}>{after}</WarpLayer>
      <WarpLayer width={width} height={height} draw={draw(0)}>{before}</WarpLayer>
    </AbsoluteFill>
  );
};
