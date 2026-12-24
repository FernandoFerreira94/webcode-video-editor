import React from 'react';
import { program } from '../../core/gl';
import { WarpLayer, type FieldDraw } from '../layers/WarpLayer';

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

/**
 * Base das transições de vidro e de 3D. O corpo define `void warp(vec2 p, out Hit h)`: de que ponto da cena vem o
 * ponto `p` da tela, quanto a cena o cobre e que luz e sombra vão por cima. Tudo em px, com y para baixo.
 * `side` diz qual cena está sendo desenhada (0 = a de antes, 1 = a de depois).
 */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float side, p01, k, peak;
uniform vec4 a, b;
uniform vec3 colorA, colorB;
layout(location = 0) out vec4 field;
layout(location = 1) out vec4 light;
struct Hit { vec2 src; float cover; vec4 light; };
const float PI = 3.14159265359;
float sat(float x){ return clamp(x, 0.0, 1.0); }
/** Põe uma luz por cima da outra; as duas com alfa pré-multiplicado. */
vec4 over(vec4 top, vec4 under){ return top + under * (1.0 - top.a); }
vec4 white(float x){ return vec4(sat(x)); }
vec4 black(float x){ return vec4(0.0, 0.0, 0.0, sat(x)); }
/** Espelha o que passa da borda: a cena nunca mostra vazio onde o vidro puxa de fora dela. */
vec2 mirror(vec2 s){ vec2 m = mod(s, size * 2.0); return min(m, size * 2.0 - m); }
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
`;

const TAIL = `
void main(){
  Hit h = Hit(gl_FragCoord.xy, 1.0, vec4(0.0));
  warp(gl_FragCoord.xy, h);
  if (h.cover <= 0.0) { field = vec4(0.0); light = h.light; return; }
  // Folga na borda: o mapa tem 8 bits e, longe do lugar, um arredondamento leria fora da cena. Parado, a folga some.
  float slack = 0.5 + min(10.0, distance(h.src, gl_FragCoord.xy) * 0.02);
  field = vec4(clamp(h.src, vec2(slack), size - slack), sat(h.cover), 1.0);
  light = h.light;
}`;

export type FieldUniforms = {
  /** Progresso de 0 a 1, o avanço já com aceleração e o pico no corte (0 → 1 → 0). */
  p: number;
  k: number;
  peak: number;
  a?: [number, number, number, number];
  b?: [number, number, number, number];
  colorA: [number, number, number];
  colorB: [number, number, number];
};

/** "#RRGGBB" → três números de 0 a 1. Outro formato de cor vira branco. */
export const rgb = (hex: string): [number, number, number] => {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xffffff;
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Uma cena deformada pelo shader `body`. `name` identifica o programa guardado entre quadros. */
export const FieldWarp: React.FC<{
  name: string;
  body: string;
  side: 0 | 1;
  uniforms: FieldUniforms;
  width: number;
  height: number;
  children: React.ReactNode;
}> = ({ name, body, side, uniforms, width, height, children }) => {
  const draw: FieldDraw = ({ gl, memo }) => {
    const prog = memo(`field-${name}`, (g) => program(g, VERTEX, HEAD + body + TAIL));
    const u = (key: string) => gl.getUniformLocation(prog, key);
    gl.useProgram(prog);
    gl.bindVertexArray(null);
    gl.uniform2f(u('size'), width, height);
    gl.uniform1f(u('side'), side);
    gl.uniform1f(u('p01'), uniforms.p);
    gl.uniform1f(u('k'), uniforms.k);
    gl.uniform1f(u('peak'), uniforms.peak);
    gl.uniform4f(u('a'), ...(uniforms.a ?? ([0, 0, 0, 0] as const)));
    gl.uniform4f(u('b'), ...(uniforms.b ?? ([0, 0, 0, 0] as const)));
    gl.uniform3f(u('colorA'), ...uniforms.colorA);
    gl.uniform3f(u('colorB'), ...uniforms.colorB);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return (
    <WarpLayer width={width} height={height} draw={draw}>
      {children}
    </WarpLayer>
  );
};
