import { program, type GlScope } from '../core/gl';
import { FINAL_FS, FULL_VS, PROGRAMS, type SceneId } from './shaders';
import { CARD_SIZE, drawCards, SCREEN_SIZE, stack, wordField } from './textures';
import { stateAt, type State, type Uniform } from './timeline';

type GL = WebGL2RenderingContext;
type Slot = { at: WebGLUniformLocation; type: number };

export const compile = (gl: GL, fragment: string) => {
  const prog = program(gl, FULL_VS, fragment);
  const slots: Record<string, Slot> = {};
  const total = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i++) {
    const info = gl.getActiveUniform(prog, i)!;
    slots[info.name.replace('[0]', '')] = { at: gl.getUniformLocation(prog, info.name)!, type: info.type };
  }
  const set = (name: string, value: Uniform) => {
    const slot = slots[name];
    if (!slot) return; // o compilador tira o que a cena não usa
    const v = typeof value === 'number' ? [value] : value;
    if (slot.type === gl.FLOAT) gl.uniform1fv(slot.at, v);
    else if (slot.type === gl.FLOAT_VEC2) gl.uniform2fv(slot.at, v);
    else if (slot.type === gl.FLOAT_VEC3) gl.uniform3fv(slot.at, v);
    else if (slot.type === gl.FLOAT_VEC4) gl.uniform4fv(slot.at, v);
    else if (slot.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(slot.at, false, v);
    else if (slot.type === gl.INT_VEC3) gl.uniform3iv(slot.at, v);
    else gl.uniform1iv(slot.at, v);
  };
  return { prog, set };
};

export const target = (gl: GL, w: number, h: number) => {
  // Sem isto não há onde somar as amostras com precisão.
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('objeto3d: a placa de vídeo não aceita textura de ponto flutuante');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo };
};

export type Shot = {
  time: number;
  fps: number;
  /** Instantes somados por quadro: é o que dá o borrão de movimento e alisa as bordas. */
  samples: number;
  /** Cor do fundo em luz linear. */
  background: number[];
  screens: HTMLImageElement[];
  /** Muda quando a lista de telas muda, para refazer a textura. */
  screensKey: string;
};

/** Fração do quadro em que o obturador fica aberto. */
const SHUTTER = 0.5;

export const drawObjeto = ({ gl, memo }: GlScope, w: number, h: number, shot: Shot) => {
  const vao = memo('objeto3d:vao', () => gl.createVertexArray());
  const sum = memo(`objeto3d:sum:${w}x${h}`, () => target(gl, w, h));
  const name = memo('objeto3d:word', () => wordField(gl));
  const cards = memo('objeto3d:cards', () => stack(gl, ...CARD_SIZE, drawCards()));
  const screens = memo(`objeto3d:screens:${shot.screensKey}`, () => stack(gl, ...SCREEN_SIZE, shot.screens));
  const scene = (id: SceneId) => memo(`objeto3d:${id}`, () => compile(gl, PROGRAMS[id]));
  const final = memo('objeto3d:final', () => compile(gl, FINAL_FS));

  gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(vao);
  const bind = (unit: number, kind: number, tex: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, tex);
  };
  bind(0, gl.TEXTURE_2D, name.tex);
  bind(1, gl.TEXTURE_2D_ARRAY, screens);
  bind(2, gl.TEXTURE_2D_ARRAY, cards);

  gl.bindFramebuffer(gl.FRAMEBUFFER, sum.fbo);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const now = stateAt(shot.time, name.cells);
  for (let i = 0; i < shot.samples; i++) {
    const slice = (i + 0.5) / shot.samples - 0.5;
    const at = shot.time + (slice * SHUTTER) / shot.fps;
    const state: State = stateAt(at, name.cells);
    // Amostra que cairia na cena vizinha fica nesta: as duas não se somam no mesmo quadro.
    const use = state.scene === now.scene ? state : now;
    const { prog, set } = scene(use.scene);
    gl.useProgram(prog);
    set('uText', 0);
    set('uScreens', 1);
    set('uCards', 2);
    set('uRes', [w, h]);
    set('uJit', shot.samples > 1 ? [((i * 0.618034 + 0.5) % 1) - 0.5, slice] : [0, 0]);
    set('uBg', shot.background);
    set('uLod', Math.max(0, Math.log2(1920 / h)));
    set('uWeight', 1 / shot.samples);
    // Na chicotada a posição da câmera fica parada dentro do quadro: quem borra é o passo final.
    const still = now.blur[0] || now.blur[1] ? { uEye: now.uniforms.uEye, uAt: now.uniforms.uAt } : {};
    for (const [key, value] of Object.entries({ ...use.uniforms, ...still })) set(key, value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(final.prog);
  bind(3, gl.TEXTURE_2D, sum.tex);
  final.set('uSum', 3);
  final.set('uRes', [w, h]);
  // Velocidade em unidades do mundo por segundo; 10 unidades = altura da tela.
  const px = (v: number) => Math.min(0.45 * h, ((v / shot.fps) * SHUTTER * h) / 10 * 1.6);
  final.set('uBlur', [px(now.blur[0]), px(now.blur[1])]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE0);
};
