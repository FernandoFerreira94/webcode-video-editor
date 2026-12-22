import React, { useLayoutEffect, useRef } from 'react';

/**
 * WebGL2 próprio, sem biblioteca. Existe UM contexto para a página toda: o navegador só aceita uns 16, e o painel
 * do editor mostra dezenas de cards. Cada elemento desenha nele e copia o resultado para o seu canvas 2D na hora,
 * então o quadro já está pronto quando o Remotion fotografa a tela.
 * O desenho só pode depender do número do quadro: nada de Date, Math.random ou estado guardado entre quadros.
 */
type Shared = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; cache: Map<string, unknown> };
let shared: Shared | null = null;

export const getShared = (): Shared | null => {
  if (shared && !shared.gl.isContextLost()) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  shared = { gl, canvas, cache: new Map() };
  return shared;
};

/** Guarda programas, malhas e texturas entre quadros. Se o contexto cair, tudo é refeito com ele. */
export type GlScope = { gl: WebGL2RenderingContext; memo: <T>(key: string, make: (gl: WebGL2RenderingContext) => T) => T };

export type DrawGl = (scope: GlScope, width: number, height: number) => void;

/** Canvas do tamanho pedido, redesenhado a cada render do React. `draw` começa com a tela limpa e transparente. */
export const GlCanvas: React.FC<{ width: number; height: number; draw: DrawGl; style?: React.CSSProperties }> = ({ width, height, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const out = ref.current?.getContext('2d');
    const s = getShared();
    if (!out) return;
    out.clearRect(0, 0, width, height);
    if (!s) return;
    if (s.canvas.width !== width || s.canvas.height !== height) {
      s.canvas.width = width;
      s.canvas.height = height;
    }
    const { gl, cache } = s;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw({ gl, memo: (key, make) => (cache.has(key) ? cache.get(key) : cache.set(key, make(gl)).get(key)) as never }, width, height);
    out.drawImage(s.canvas, 0, 0);
  });
  return <canvas ref={ref} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, width, height, ...style }} />;
};

export const program = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source.trim());
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Shader inválido: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`Programa inválido: ${gl.getProgramInfoLog(prog)}`);
  return prog;
};
