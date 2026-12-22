import React, { useId, useLayoutEffect, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { getShared, program, type GlScope } from '../../core/gl';
import { readTiles } from './tiles';

/**
 * Deforma DOM vivo ponto a ponto, com uma cópia só da cena.
 *
 * Um shader calcula, para cada ponto da tela, de que ponto da cena ele deve vir. Esse mapa é pintado num canvas ao
 * lado da cena, dentro do mesmo elemento, e o filtro SVG `feDisplacementMap` lê as duas coisas de uma vez. Assim não
 * existe `feImage`, que carrega fora de hora e falha no render.
 *
 * O mapa tem 8 bits: num deslocamento de 1000 px cada degrau valeria 8 px e o texto sairia serrilhado. Por isso a tela
 * é dividida em ladrilhos: o filtro move a cena pelo deslocamento médio do ladrilho, e o mapa guarda só a sobra.
 */
export const TILES = { cols: 6, rows: 10, pad: 6 };

/**
 * Pinta duas saídas do tamanho da tela, com y para baixo:
 *  - location 0: (x na cena, y na cena, quanto a cena cobre o ponto de 0 a 1, livre)
 *  - location 1: luz e sombra por cima da cena, com alfa pré-multiplicado
 */
export type FieldDraw = (scope: GlScope, width: number, height: number) => void;

const FULL = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const ENCODE = `#version 300 es
precision highp float;
uniform sampler2D field;
uniform vec4 tile[${TILES.cols * TILES.rows}];
uniform vec2 atlas, cell;
out vec4 color;
void main(){
  vec2 p = vec2(gl_FragCoord.x, atlas.y - gl_FragCoord.y);
  vec2 box = cell + ${TILES.pad * 2}.0;
  ivec2 t = ivec2(p / box);
  vec2 screen = vec2(t) * cell + p - vec2(t) * box - ${TILES.pad}.0;
  ivec2 at = clamp(ivec2(floor(screen)), ivec2(0), textureSize(field, 0) - 1);
  vec4 f = texelFetch(field, at, 0);
  vec4 k = tile[t.y * ${TILES.cols} + t.x];
  color = vec4(clamp((f.xy - vec2(at) - 0.5 - k.xy) / k.z + 0.5, 0.0, 1.0), f.z, 1.0);
}`;

const COPY = `#version 300 es
precision highp float;
uniform sampler2D image; uniform float top;
out vec4 color;
void main(){ color = texelFetch(image, ivec2(gl_FragCoord.x, top - gl_FragCoord.y), 0); }`;

/** A leitura de volta da placa de vídeo é cara; uma amostra a cada tantos pontos já acha os extremos do ladrilho. */
const SKIP = 4;

type Target = { fbo: WebGLFramebuffer; field: WebGLTexture; light: WebGLTexture; small: WebGLFramebuffer };
const makeTarget = (gl: WebGL2RenderingContext, width: number, height: number): Target => {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Esta placa de vídeo não aceita textura de ponto flutuante, usada pelas transições de fios');
  const texture = (format: number, attachment: number) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, t, 0);
    return t;
  };
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  const field = texture(gl.RGBA32F, gl.COLOR_ATTACHMENT0);
  const light = texture(gl.RGBA8, gl.COLOR_ATTACHMENT1);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  const small = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, small);
  const pixels = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, pixels);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA32F, Math.ceil(width / SKIP), Math.ceil(height / SKIP));
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, pixels);
  return { fbo, field, light, small };
};

export const WarpLayer: React.FC<{ width: number; height: number; draw: FieldDraw; children: React.ReactNode }> = ({ width, height, draw, children }) => {
  const id = `warp${useId().replace(/[^\w-]/g, '')}`;
  const { cols, rows, pad } = TILES;
  // Inteiros: ladrilho com borda no meio de um ponto deixaria uma linha entre vizinhos.
  const [cw, ch] = [Math.ceil(width / cols), Math.ceil(height / rows)];
  const [aw, ah] = [cols * (cw + pad * 2), rows * (ch + pad * 2)];
  const map = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
  const filter = useRef<SVGFilterElement>(null);

  useLayoutEffect(() => {
    const shared = getShared();
    const [mapOut, lightOut] = [map.current?.getContext('2d'), light.current?.getContext('2d')];
    if (!shared || !mapOut || !lightOut || !filter.current) return;
    const { gl, cache, canvas } = shared;
    const scope: GlScope = { gl, memo: (key, make) => (cache.has(key) ? cache.get(key) : cache.set(key, make(gl)).get(key)) as never };
    const target = scope.memo(`warp-${width}x${height}`, () => makeTarget(gl, width, height));

    // 1. O mapa em ponto flutuante, com luz e sombra.
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    draw(scope, width, height);
    gl.disable(gl.DEPTH_TEST);

    // 2. O deslocamento médio e a folga de cada ladrilho.
    const [sw, sh] = [Math.ceil(width / SKIP), Math.ceil(height / SKIP)];
    const pixels = new Float32Array(sw * sh * 4);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.small);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, sw, sh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.small);
    gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.FLOAT, pixels);
    const tiles = readTiles(pixels, sw, sh, { x: width / sw, y: height / sh }, { width: cw, height: ch, cols, rows });

    // 3. A sobra em 8 bits, um ladrilho ao lado do outro com margem para a escala da prévia não misturar vizinhos.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (canvas.width !== aw || canvas.height !== ah) {
      canvas.width = aw;
      canvas.height = ah;
    }
    gl.activeTexture(gl.TEXTURE0);
    const encode = scope.memo('warp-encode', () => program(gl, FULL, ENCODE));
    gl.useProgram(encode);
    gl.bindVertexArray(null);
    gl.viewport(0, 0, aw, ah);
    gl.bindTexture(gl.TEXTURE_2D, target.field);
    gl.uniform1i(gl.getUniformLocation(encode, 'field'), 0);
    gl.uniform2f(gl.getUniformLocation(encode, 'atlas'), aw, ah);
    gl.uniform2f(gl.getUniformLocation(encode, 'cell'), cw, ch);
    gl.uniform4fv(gl.getUniformLocation(encode, 'tile'), new Float32Array(tiles.flatMap((t) => [t.x, t.y, t.scale, 0])));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    mapOut.drawImage(canvas, 0, 0);

    const copy = scope.memo('warp-copy', () => program(gl, FULL, COPY));
    gl.useProgram(copy);
    gl.bindTexture(gl.TEXTURE_2D, target.light);
    gl.uniform1i(gl.getUniformLocation(copy, 'image'), 0);
    gl.uniform1f(gl.getUniformLocation(copy, 'top'), ah);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    lightOut.clearRect(0, 0, width, height);
    lightOut.drawImage(canvas, 0, 0, width, height, 0, 0, width, height);

    const move = filter.current.querySelectorAll('[data-move]');
    const bend = filter.current.querySelectorAll('[data-bend]');
    tiles.forEach((t, i) => {
      move[i].setAttribute('dx', String(-t.x));
      move[i].setAttribute('dy', String(-t.y));
      bend[i].setAttribute('scale', String(t.scale));
    });
  });

  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return { i, c, r, box: { x: c * cw, y: r * ch, width: cw, height: ch } };
  });
  return (
    <AbsoluteFill>
      <svg width={0} height={0} aria-hidden style={{ position: 'absolute' }}>
        {/* A região vai além da tela porque a cena é empurrada para fora dela antes de ser lida. */}
        <filter ref={filter} id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={-width} y={-height} width={width * 3} height={height * 3 + ah} colorInterpolationFilters="sRGB">
          {tiles.map(({ i, c, r, box }) => (
            <React.Fragment key={i}>
              <feOffset in="SourceGraphic" dx={-c * pad * 2 - pad} dy={-r * pad * 2 - pad - height} {...box} result={`map${i}`} />
              <feOffset data-move in="SourceGraphic" result={`scene${i}`} />
              <feDisplacementMap data-bend in={`scene${i}`} in2={`map${i}`} xChannelSelector="R" yChannelSelector="G" {...box} result={`bent${i}`} />
            </React.Fragment>
          ))}
          <feMerge result="bent">{tiles.map(({ i }) => <feMergeNode key={i} in={`bent${i}`} />)}</feMerge>
          <feMerge result="maps">{tiles.map(({ i }) => <feMergeNode key={i} in={`map${i}`} />)}</feMerge>
          {/* O azul do mapa diz quanto a cena cobre cada ponto: vira o alfa. */}
          <feColorMatrix in="maps" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="cover" />
          <feComposite in="bent" in2="cover" operator="in" x={0} y={0} width={width} height={height} />
        </filter>
      </svg>
      <div style={{ position: 'absolute', width, height: height + ah, filter: `url(#${id})` }}>
        <div style={{ position: 'absolute', width, height, overflow: 'hidden' }}>{children}</div>
        <canvas ref={map} width={aw} height={ah} style={{ position: 'absolute', left: 0, top: height, width: aw, height: ah }} />
      </div>
      <canvas ref={light} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, width, height }} />
    </AbsoluteFill>
  );
};
