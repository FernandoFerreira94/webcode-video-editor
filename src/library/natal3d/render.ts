import type { GlScope } from '../core/gl';
import { compile } from '../objeto3d/render';
import { wordField } from '../objeto3d/textures';
import { FINAL_FS, PROGRAMS, type NatalScene } from './shaders';
import type { State } from './timeline';

type GL = WebGL2RenderingContext;

/** Onde as amostras se somam. Os níveis menores servem de brilho em volta das luzes. */
export const target = (gl: GL, w: number, h: number) => {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('natal3d: a placa de vídeo não aceita textura de ponto flutuante');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo };
};

/** Fração do quadro em que o obturador fica aberto. */
const SHUTTER = 0.5;

/** `samples`: instantes somados por quadro, que dão o borrão de movimento e alisam as bordas. */
export const drawNatal = ({ gl, memo }: GlScope, w: number, h: number, shot: { time: number; fps: number; samples: number; fade: number; stateAt: (t: number) => State }) => {
  const { stateAt } = shot;
  const vao = memo('natal3d:vao', () => gl.createVertexArray());
  const sum = memo(`natal3d:sum:${w}x${h}`, () => target(gl, w, h));
  const name = memo('objeto3d:word', () => wordField(gl));
  const scene = (id: NatalScene) => memo(`natal3d:${id}`, () => compile(gl, PROGRAMS[id]));
  const final = memo('natal3d:final', () => compile(gl, FINAL_FS));

  gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, name.tex);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum.fbo);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const now = stateAt(shot.time);
  for (let i = 0; i < shot.samples; i++) {
    const slice = (i + 0.5) / shot.samples - 0.5;
    const state = stateAt(shot.time + (slice * SHUTTER) / shot.fps);
    // Amostra que cairia na cena vizinha fica nesta: as duas não se somam no mesmo quadro.
    const use = state.scene === now.scene ? state : now;
    const { prog, set } = scene(use.scene);
    gl.useProgram(prog);
    set('uText', 0);
    set('uRes', [w, h]);
    set('uLoops', [5, 12, 190]);
    set('uJit', shot.samples > 1 ? [((i * 0.618034 + 0.5) % 1) - 0.5, slice] : [0, 0]);
    set('uWeight', 1 / shot.samples);
    for (const [key, value] of Object.entries(use.uniforms)) set(key, value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(final.prog);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, sum.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  final.set('uSum', 1);
  final.set('uRes', [w, h]);
  final.set('uFade', shot.fade);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE0);
};
