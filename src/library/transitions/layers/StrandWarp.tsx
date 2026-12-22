import React from 'react';
import { program } from '../../core/gl';
import { WarpLayer, type FieldDraw } from './WarpLayer';
import { EMPTY, strandTable, type Strand } from './strands';

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D table;
uniform int polar, sideways, flip, count, samples, reach;
uniform vec2 size, origin;
uniform float alongLength, spacing, start, gloss;
uniform vec3 glow;
uniform float glowSize;
layout(location = 0) out vec4 field;
layout(location = 1) out vec4 light;
const float TAU = 6.28318530718;

void main(){
  field = vec4(0.0); light = vec4(0.0);
  vec2 p = gl_FragCoord.xy;
  // Ao longo do fio e atravessado; nos fios retos sideways troca x por y e flip inverte o sentido.
  vec2 q = polar == 1 ? vec2(length(p - origin), atan(p.y - origin.y, p.x - origin.x)) : sideways == 1 ? p : p.yx;
  if (flip == 1) q.x = alongLength - q.x;
  float at = clamp(q.x / alongLength, 0.0, 1.0) * float(samples - 1);
  int j = min(int(at), samples - 2);
  float f = at - float(j);
  float px = polar == 1 ? q.x : 1.0;
  float drift = mix(texelFetch(table, ivec2(j, count), 0).x, texelFetch(table, ivec2(j + 1, count), 0).x, f);
  int first = int(floor((q.y - drift) / spacing));
  float best = 0.0; float total = 0.0; float across = 0.0; vec4 hit; vec4 rest;
  for (int k = -reach; k <= reach; k++) {
    int i = first + k;
    if (polar == 1) i = ((i % count) + count) % count;
    else if (i < 0 || i >= count) continue;
    vec4 a = texelFetch(table, ivec2(j, i), 0), b = texelFetch(table, ivec2(j + 1, i), 0);
    if (a.x <= ${EMPTY / 2}.0 || b.x <= ${EMPTY / 2}.0) continue;
    vec4 s = mix(a, b, f);
    float d = q.y - s.y;
    if (polar == 1) d -= TAU * floor(d / TAU + 0.5);
    float cover = clamp((s.z - abs(d)) * px + 0.5, 0.0, 1.0);
    if (cover <= 0.0) continue;
    // Dois fios encostados cobrem meio ponto cada um: somados, a emenda some.
    total += cover;
    vec4 r = texelFetch(table, ivec2(samples, i), 0);
    float rank = cover < 0.5 ? cover : 1.0 + r.z;
    if (rank > best) { best = rank; across = d / max(s.z, 1e-6); hit = vec4(s.x, 0.0, s.w, 0.0); rest = r; }
  }
  if (best <= 0.0) return;
  float along = hit.x - start;
  float side = rest.x + clamp(across, -1.0, 1.0) * rest.y;
  if (flip == 1) along = alongLength - along;
  vec2 src = polar == 1 ? origin + along * vec2(cos(side), sin(side)) : sideways == 1 ? vec2(along, side) : vec2(side, along);
  vec2 edge = min(src, size - src);
  float inside = clamp(min(edge.x, edge.y) + 1.0, 0.0, 1.0);
  float cover = min(1.0, total) * inside;
  if (cover <= 0.0) return;
  // O mapa de 8 bits arredonda alguns pixels quando o ponto vem de longe: a folga evita ler além da borda da cena,
  // onde fica o próprio mapa. Ponto parado não tem folga, e a cena em repouso continua idêntica.
  float slack = 0.5 + min(10.0, distance(src, p) * 0.02);
  field = vec4(clamp(src, vec2(slack), size - slack), cover, 1.0);
  // O fio é roliço: escurece nas beiras e pega um filete de luz do lado esquerdo.
  float relief = hit.z * gloss;
  float t = clamp(abs(across), 0.0, 1.0);
  float dark = relief * 0.82 * (1.0 - sqrt(max(0.0, 1.0 - t * t)));
  float shine = relief * 0.34 * exp(-pow((across + 0.38) / 0.2, 2.0));
  float heat = glowSize > 0.0 ? relief * exp(-q.x / glowSize) * 0.85 : 0.0;
  vec4 l = vec4(0.0, 0.0, 0.0, dark);
  l = l * (1.0 - heat) + vec4(glow, 1.0) * heat;
  l = l * (1.0 - shine) + vec4(shine);
  light = l * cover;
}`;

export type StrandLook = {
  /** Buraco para onde os fios apontam; sem ele, os fios são retos. */
  origin?: readonly [number, number];
  /** Sentido dos fios retos. */
  along?: 'x' | 'y';
  /** Inverte o sentido: a ponta passa a ser o fim da tela. */
  flip?: boolean;
  /** Onde esta cena começa na fita, em px. */
  start?: number;
  /** Força do relevo roliço (0 = chapado). */
  gloss?: number;
  /** Brasa perto do buraco. */
  glow?: { rgb: [number, number, number]; size: number };
};

/** Desenha uma cena feita de fios. `strands` diz onde cada um está; `length` e `across` são as medidas da malha. */
export const StrandWarp: React.FC<
  { strands: Strand[]; length: number; across: number; width: number; height: number; children: React.ReactNode } & StrandLook
> = ({ strands, length, across, width, height, origin, along = 'y', flip = false, start = 0, gloss = 1, glow, children }) => {
  const draw: FieldDraw = ({ gl, memo }) => {
    const spacing = across / strands.length;
    const table = strandTable(strands, length, spacing);
    const prog = memo('strand-warp', (g) => program(g, VERTEX, FRAGMENT));
    const texture = memo('strand-table', (g) => g.createTexture());
    gl.useProgram(prog);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, table.samples + 1, table.strands + 1, 0, gl.RGBA, gl.FLOAT, table.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    gl.uniform1i(u('table'), 0);
    gl.uniform1i(u('polar'), origin ? 1 : 0);
    gl.uniform1i(u('sideways'), along === 'x' ? 1 : 0);
    gl.uniform1i(u('flip'), flip ? 1 : 0);
    gl.uniform1i(u('count'), table.strands);
    gl.uniform1i(u('samples'), table.samples);
    gl.uniform1i(u('reach'), table.reach);
    gl.uniform2f(u('size'), width, height);
    gl.uniform2f(u('origin'), origin?.[0] ?? 0, origin?.[1] ?? 0);
    gl.uniform1f(u('alongLength'), length);
    gl.uniform1f(u('spacing'), spacing);
    gl.uniform1f(u('start'), start);
    gl.uniform1f(u('gloss'), gloss);
    gl.uniform3f(u('glow'), ...(glow?.rgb ?? ([0, 0, 0] as const)));
    gl.uniform1f(u('glowSize'), glow?.size ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return (
    <WarpLayer width={width} height={height} draw={draw}>
      {children}
    </WarpLayer>
  );
};
