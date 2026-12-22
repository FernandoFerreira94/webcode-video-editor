import { program, type GlScope } from '../core/gl';
import { devices, type Rig } from './devices';
import { keyboard, slabMesh, type Mesh } from './geometry';
import { apply, mul, perspective, rotX, rotY, rotZ, scale, translate, type Mat4, type Vec3 } from './math';
import { BLOCK_VS, COPY_FS, FINAL_FS, FLOOR_FS, FLOOR_VS, FULL_VS, SLAB_FS, SLAB_VS } from './shaders';
import { screenSize } from './screen';
import { clamp, smooth, type Pose } from './timeline';

type GL = WebGL2RenderingContext;

/** Distância da câmera: longe e com lente fechada, como foto de produto, para o objeto não entortar nas bordas. */
const EYE = 13;
/** Unidades que precisam caber na largura e na altura da tela. */
const FIT = { w: 3.62, h: 4.7, titled: 5.6 };
/** Com rótulo em cima, o objeto desce esta fração da altura. */
const TITLE_DROP = 0.035;

export type Scene = {
  /** Uma pose por amostra do borrão de movimento. */
  poses: (Pose & { intro: number })[];
  body: Vec3;
  tints: [Vec3, Vec3];
  size: number;
  /** Reserva o alto da tela para o rótulo. */
  titled: boolean;
  /** Em vez de deformar, o objeto se desfaz em blocos que montam o outro. */
  scatter: boolean;
  labelFont: string;
  /** Desenha a tela viva deste quadro. */
  paintScreen: (canvas: HTMLCanvasElement) => void;
};

/** '#rrggbb' em luz linear, que é como a iluminação soma. */
export const linear = (hex: string): Vec3 =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Vec3;

/** Programa com os endereços dos uniforms já lidos. */
const makeProgram = (gl: GL, vertex: string, fragment: string) => {
  const prog = program(gl, vertex, fragment);
  const at: Record<string, WebGLUniformLocation> = {};
  const total = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i++) {
    const name = gl.getActiveUniform(prog, i)!.name;
    at[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, name)!;
  }
  return { prog, at };
};

const buffer = (gl: GL, target: number, data: Float32Array | Uint16Array) => {
  const b = gl.createBuffer();
  gl.bindBuffer(target, b);
  gl.bufferData(target, data, gl.STATIC_DRAW);
  return b;
};

const makeMesh = (gl: GL, mesh: Mesh, instances?: Float32Array) => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  buffer(gl, gl.ARRAY_BUFFER, mesh.vertices);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
  }
  const live = instances ? buffer(gl, gl.ARRAY_BUFFER, instances) : null;
  if (live) {
    for (const [i, size, offset] of [[2, 4, 0], [3, 4, 16], [4, 1, 32]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, offset);
      gl.vertexAttribDivisor(i, 1);
    }
  }
  buffer(gl, gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
  gl.bindVertexArray(null);
  return { vao, count: mesh.indices.length, live };
};

const makeQuad = (gl: GL) => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  buffer(gl, gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
};

/** Texto visto de lado continua nítido na textura que estiver ligada. */
const sharpen = (gl: GL) => {
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
};

const LABEL = { cols: 14, cell: 128 };
/** Desenho das letras das teclas: uma célula por tecla, feito uma vez. */
const makeLabels = (gl: GL, font: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL.cols * LABEL.cell;
  canvas.height = Math.ceil(keyboard.length / LABEL.cols) * LABEL.cell;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  keyboard.forEach((k, i) => {
    c.font = `500 ${k.label.length > 1 ? 36 : 52}px ${font}`;
    c.save();
    c.translate((i % LABEL.cols) * LABEL.cell + LABEL.cell / 2, Math.floor(i / LABEL.cols) * LABEL.cell + LABEL.cell / 2);
    // A célula é quadrada e a tecla não: desfaz aqui a esticada que virá na hora de colar.
    c.scale(Math.min(1, 1 / ((k.w * 14) / 1.02)), 1);
    c.fillText(k.label, 0, 3);
    c.restore();
  });
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  sharpen(gl);
  return { tex, rows: canvas.height / LABEL.cell };
};

/** Telas de rascunho: uma com suavização para cada amostra, e uma em ponto flutuante para somar todas. */
const makeTargets = (gl: GL, w: number, h: number) => {
  const float = gl.getExtension('EXT_color_buffer_float');
  const format = float ? gl.RGBA16F : gl.RGBA8;
  const max = Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) as Int32Array));
  const samples = Math.min(4, max);
  const smoothed = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, smoothed);
  for (const [attachment, f] of [[gl.COLOR_ATTACHMENT0, format], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]] as const) {
    const rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, rb);
  }
  const flat = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo };
  };
  return { smoothed, one: flat(), sum: flat() };
};

type Piece = { model: Mat4; half: Vec3; round: [number, number]; kind: number; curl?: number; rubber?: number };

/** Peças do aparelho no espaço do próprio objeto, a partir das medidas. */
export const piecesOf = (r: Rig): { panel: Piece; base: Piece; neck: Piece; button: Piece; island: Piece } => {
  const panel = mul(translate(0, r.footY, r.footZ), rotX(-r.tilt), translate(0, r.panelH / 2, 0));
  // Acima do pé a haste acompanha a inclinação do painel; sem isso ela furaria a tela enquanto a tampa deita.
  const along = (y: number, z: number) => (y > 0 ? [y * Math.cos(r.tilt), z - y * Math.sin(r.tilt)] : [y, z]);
  const [[y0, z0], [y1, z1]] = [along(r.neckY0, r.neckZ0), along(r.neckY1, r.neckZ1)];
  const [ay, az] = [r.footY + y0, r.footZ + z0];
  const [dy, dz] = [y0 - y1, z0 - z1];
  const hidden = r.neckY0 > 0.08 && r.neckZ0 > -0.03;
  const neckD = hidden ? Math.min(r.neckD, r.panelD * 0.7) : r.neckD;
  const neckL = Math.max(0.01, Math.hypot(dy, dz));
  const s = r.island;
  return {
    panel: { model: panel, half: [r.panelW / 2, r.panelH / 2, r.panelD / 2], round: [r.panelR, r.panelBevel], kind: 1 },
    base: {
      model: mul(translate(0, r.footY + r.baseY, r.footZ + r.baseZ), rotX(-r.baseAngle), translate(0, -r.baseL / 2, 0)),
      half: [r.baseW / 2, r.baseL / 2, r.baseD / 2],
      round: [r.baseR, r.baseD * (0.3 + 0.18 * r.rubber)],
      kind: 2,
      curl: r.baseCurl,
      rubber: r.rubber,
    },
    neck: {
      model: mul(translate(0, ay, az), rotX(Math.atan2(dz, dy)), translate(0, -neckL / 2, 0)),
      half: [r.neckW / 2, neckL / 2, neckD / 2],
      round: [r.neckR, neckD * 0.48],
      kind: 0,
      curl: r.neckCurl,
      rubber: r.rubber,
    },
    button: {
      model: mul(panel, translate(r.panelW / 2 + r.buttonOut - 0.08, r.buttonY, 0)),
      half: [0.08, r.buttonLen / 2, r.buttonD / 2],
      round: [0.03 + r.buttonOut * 0.4, 0.016 + Math.max(0, r.buttonOut) * 0.6],
      kind: 0,
    },
    island: {
      model: mul(panel, translate(-r.panelW / 2 + 0.42, r.panelH / 2 - 0.6, -r.panelD / 2)),
      half: [0.24 * s, 0.42 * s, 0.045 * s],
      round: [0.2 * s, 0.02 * s],
      kind: 4,
    },
  };
};

const corners = ([x, y, z]: Vec3): Vec3[] => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c): Vec3 => [a * x, b * y, c * z])));

/** Quanto subir o conjunto para nada atravessar o chão: a base desdobrando empurra o objeto para cima. */
const liftOf = (pieces: Piece[]) =>
  Math.max(0, -Math.min(...pieces.filter((p) => !p.rubber).flatMap((p) => corners(p.half).map((v) => apply(p.model, v)[1]))));

/** Inversa de matriz sem deformação (giro, lugar e uma escala igual nos três eixos). */
const invert = (m: Mat4): Mat4 => {
  const s = 1 / (m[0] ** 2 + m[1] ** 2 + m[2] ** 2);
  const o = new Float32Array(16);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) o[c * 4 + r] = m[r * 4 + c] * s;
    o[12 + r] = -(m[r * 4] * m[12] + m[r * 4 + 1] * m[13] + m[r * 4 + 2] * m[14]) * s;
  }
  o[15] = 1;
  return o;
};

/** O enquadramento segue contínuo mesmo quando a forma troca (modo partículas). */
const frameOf = ({ focusY, pitch, zoom, swing, float }: Rig) => ({ focusY, pitch, zoom, swing, float });

const FLOATS_PER_KEY = 9;

/** Grade de blocos de cada peça que se desfaz: painel, base e haste. */
const GRIDS = [[20, 34], [18, 16], [8, 12]];
const blockCells = new Float32Array(GRIDS.flatMap(([cols, rows], piece) => Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols), piece, 0]).flat()));
/** Base e haste guardadas dentro do corpo (celular, tablet) não contam como peças do objeto. */
const visible = (r: Rig) => r.baseL > 0.5;

export const drawScene = ({ gl, memo }: GlScope, w: number, h: number, scene: Scene) => {
  const slab = memo('morph3d:slab', () => makeProgram(gl, SLAB_VS, SLAB_FS));
  const floor = memo('morph3d:floor', () => makeProgram(gl, FLOOR_VS, FLOOR_FS));
  const copy = memo('morph3d:copy', () => makeProgram(gl, FULL_VS, COPY_FS));
  const final = memo('morph3d:final', () => makeProgram(gl, FULL_VS, FINAL_FS));
  const mesh = memo('morph3d:mesh', () => makeMesh(gl, slabMesh(14, 14, 7, 10)));
  const keyMesh = memo('morph3d:keys', () => makeMesh(gl, slabMesh(3, 1, 2, 1), new Float32Array(keyboard.length * FLOATS_PER_KEY)));
  const blockMesh = memo('morph3d:blockmesh', () => {
    const m = makeMesh(gl, slabMesh(1, 1, 1, 1));
    gl.bindVertexArray(m.vao);
    buffer(gl, gl.ARRAY_BUFFER, blockCells);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    return m;
  });
  const quad = memo('morph3d:quad', () => makeQuad(gl));
  const labels = memo(`morph3d:labels:${scene.labelFont}`, () => makeLabels(gl, scene.labelFont));
  const targets = memo(`morph3d:targets:${w}x${h}`, () => makeTargets(gl, w, h));
  const screen = memo('morph3d:screen', () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    sharpen(gl);
    return { tex, canvas: document.createElement('canvas') };
  });

  scene.paintScreen(screen.canvas);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, labels.tex);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, screen.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, screen.canvas);
  gl.generateMipmap(gl.TEXTURE_2D);

  gl.bindFramebuffer(gl.FRAMEBUFFER, targets.sum.fbo);
  gl.clear(gl.COLOR_BUFFER_BIT);

  const px = Math.min(w / FIT.w, h / (scene.titled ? FIT.titled : FIT.h)) * scene.size;
  scene.poses.forEach((pose, i) => {
    // Cada amostra enxerga um pedacinho diferente do pixel: a soma alisa também os brilhos finos.
    const jitter = [((i + 0.5) / scene.poses.length - 0.5) / w, ((((i * 0.618034) % 1) - 0.5) * 1) / h];
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.smoothed);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawPose(pose, perspective((2 * px * EYE) / w, (2 * px * EYE) / h, 4, 40, jitter[0], jitter[1] + (scene.titled ? 2 * TITLE_DROP : 0)));

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.smoothed);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.one.fbo);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.sum.fbo);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    full(copy, targets.one.tex, () => gl.uniform1f(copy.at.uWeight, 1 / scene.poses.length));
    gl.disable(gl.BLEND);
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  full(final, targets.sum.tex);
  gl.bindVertexArray(null);

  function full({ prog, at }: ReturnType<typeof makeProgram>, tex: WebGLTexture, more?: () => void) {
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(at.uSum, 2);
    more?.();
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawPose({ rig: view3d, intro, ...pose }: Scene['poses'][number], lens: Mat4) {
    const flying = scene.scatter && pose.p > 0 && pose.p < 1;
    const rig = flying ? { ...devices[pose.p < 0.5 ? pose.leg.from : pose.leg.to], ...frameOf(view3d) } : view3d;
    if (scene.scatter) pose = { ...pose, twist: 0, stretch: 1, roll: 0 };
    const pieces = piecesOf(rig);
    const solid = [pieces.panel, pieces.base, pieces.neck];
    const pivot = rig.focusY * rig.float;
    const lift = liftOf(solid);
    const size = rig.zoom * (0.72 + 0.28 * intro);
    const root = mul(
      translate(0, pose.hop + lift - (1 - intro) * 0.9 * rig.float, 0),
      rotY(pose.yaw - (1 - intro) * 0.9),
      translate(0, pivot, 0),
      rotZ(pose.roll),
      scale(size, size, size),
      translate(0, -pivot, 0),
    );
    // A câmera acompanha a subida, senão o objeto invadiria o título.
    const target = rig.focusY + lift * 0.85;
    const view = mul(translate(0, 0, -EYE), rotX(rig.pitch), translate(0, -target, 0));
    const viewProj = mul(lens, view);
    const eye: Vec3 = [0, target + EYE * Math.sin(rig.pitch), EYE * Math.cos(rig.pitch)];
    const panel = mul(root, pieces.panel.model);
    const panelInv = invert(panel);
    const face = screenSize(rig);
    const display: [number, number, number, number] = [0, (rig.bezelBottom - rig.bezelTop) / 2, face.w / 2, face.h / 2];

    const common = ({ prog, at }: ReturnType<typeof makeProgram>) => {
      gl.useProgram(prog);
      gl.uniformMatrix4fv(at.uViewProj, false, viewProj);
      gl.uniform3fv(at.uEye, eye);
      gl.uniform1i(at.uScreen, 0);
      gl.uniformMatrix4fv(at.uPanel, false, panel);
      gl.uniformMatrix4fv(at.uPanelInv, false, panelInv);
      gl.uniform4fv(at.uDisplay, display);
      gl.uniform1f(at.uFace, rig.panelD / 2);
      gl.uniform1f(at.uGlow, 1);
    };

    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    common(floor);
    const boxes = solid.map((p) => mul(root, p.model));
    gl.uniformMatrix4fv(floor.at.uBox, false, boxes.flatMap((m) => [...m]));
    gl.uniformMatrix4fv(floor.at.uBoxInv, false, boxes.flatMap((m) => [...invert(m)]));
    // A pulseira é curva: a caixa reta dela atravessaria o chão e deixaria um recorte na sombra.
    gl.uniform3fv(floor.at.uBoxHalf, solid.flatMap((p) => (p.rubber ? [0, 0, 0] : p.half)));
    gl.uniform2f(floor.at.uHover, clamp(rig.float), rig.panelW * 0.62);
    // Enquanto os blocos voam a sombra clareia; no pico quase não há objeto.
    const body = flying ? Math.abs(1 - 2 * smooth(pose.p)) : 1;
    gl.uniform1f(floor.at.uShade, 0.85 * intro * (0.3 + 0.7 * body));
    gl.uniform1f(floor.at.uMirror, 0.9 * intro * body);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    common(slab);
    const u = slab.at;
    gl.uniformMatrix4fv(u.uRoot, false, root);
    gl.uniform1f(u.uFlow, pose.p);
    gl.uniform3f(u.uWarp, pose.twist, pivot, pose.stretch);
    gl.uniform3fv(u.uBody, scene.body);
    gl.uniform3fv(u.uTintA, scene.tints[0]);
    gl.uniform3fv(u.uTintB, scene.tints[1]);
    gl.uniform1f(u.uScreenR, rig.screenR);
    gl.uniform1f(u.uKeysOn, clamp(rig.keys));
    gl.uniform3f(u.uCam, 0, rig.panelH / 2 - rig.camY, rig.camR);
    gl.uniform1i(u.uLabels, 1);
    const L = rig.baseL;
    const well: [number, number, number, number] = [0, L * 0.19, rig.baseW * 0.44, L * 0.245];
    gl.uniform4fv(u.uWell, well);
    gl.uniform4f(u.uPad, 0, -L * 0.285, rig.baseW * 0.2, L * 0.175);

    const draw = (p: Piece, m: { vao: WebGLVertexArrayObject; count: number }, instances = 0) => {
      gl.uniformMatrix4fv(u.uModel, false, p.model);
      gl.uniform3fv(u.uHalf, p.half);
      gl.uniform2fv(u.uRound, p.round);
      gl.uniform1i(u.uKind, p.kind);
      const grid = p.kind === 1 ? GRIDS[0] : p.kind === 2 ? GRIDS[1] : p === pieces.neck ? GRIDS[2] : [1, 1];
      gl.uniform3f(u.uCut, flying ? (pose.p < 0.5 ? 1 : 2) : 0, grid[0], grid[1]);
      gl.uniform1f(u.uCurl, p.curl ?? 0);
      gl.uniform1f(u.uRubber, clamp(p.rubber ?? 0));
      gl.uniform1f(u.uKeys, instances ? 1 : 0);
      gl.bindVertexArray(m.vao);
      if (instances) gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, instances);
      else gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    };
    for (const p of Object.values(pieces)) if (Math.min(...p.half) > 0.002) draw(p, mesh);

    if (rig.keys > 0.01) {
      const data = new Float32Array(keyboard.length * FLOATS_PER_KEY);
      const [wx, wy, ww, wh] = [well[0], well[1], well[2] - 0.035, well[3] - 0.03];
      const gap = 0.014;
      keyboard.forEach((k, i) => {
        const [cx, cy] = [k.x + k.w / 2, k.y + k.h / 2];
        // Onda: as teclas brotam do meio da dobradiça para fora.
        const wait = 0.6 * Math.hypot(cx - 0.5, cy * 0.7);
        const grow = smooth((rig.keys - wait) / 0.4) * (rig.keys > 1 ? rig.keys : 1);
        const [col, row] = [i % LABEL.cols, Math.floor(i / LABEL.cols)];
        data.set(
          [
            wx + (cx * 2 - 1) * ww, wy - (cy * 2 - 1) * wh, k.w * ww - gap, k.h * wh - gap,
            col / LABEL.cols, row / labels.rows, 1 / LABEL.cols, 1 / labels.rows, grow,
          ],
          i * FLOATS_PER_KEY,
        );
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, keyMesh.live);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      const top = mul(pieces.base.model, translate(0, 0, rig.baseD / 2));
      draw({ model: top, half: [1, 1, 0.017], round: [0.022, 0.008], kind: 3 }, keyMesh, keyboard.length);
    }
    if (flying) drawBlocks(pose.leg, pose.p, root, common);
    gl.disable(gl.DEPTH_TEST);
  }

  function drawBlocks(leg: Pose['leg'], p: number, root: Mat4, common: (p: ReturnType<typeof makeProgram>) => void) {
    // Só quem usa este modo paga a compilação.
    const blocks = memo('morph3d:blocks', () => makeProgram(gl, BLOCK_VS, SLAB_FS));
    common(blocks);
    const u = blocks.at;
    for (const [side, id] of [['A', leg.from], ['B', leg.to]] as const) {
      const rig = devices[id];
      const all = piecesOf(rig);
      const list: Piece[] = [all.panel, all.base, all.neck];
      gl.uniformMatrix4fv(u[`u${side}`], false, list.flatMap((q) => [...q.model]));
      gl.uniform3fv(u[`uHalf${side}`], list.flatMap((q, i) => (i && !visible(rig) ? [0, 0, 0] : q.half)));
      gl.uniform3fv(side === 'A' ? u.uCurls : u.uCurlsB, list.map((q) => q.curl ?? 0));
      const { w: sw, h: sh } = screenSize(rig);
      gl.uniform4f(u[`uDisplay${side}`], 0, (rig.bezelBottom - rig.bezelTop) / 2, sw / 2, sh / 2);
    }
    gl.uniformMatrix4fv(u.uRoot, false, root);
    gl.uniform2fv(u.uGrid, GRIDS.flat());
    gl.uniform1f(u.uFlow, p);
    gl.uniform3f(u.uCut, 0, 1, 1);
    gl.uniform3fv(u.uBody, scene.body);
    gl.uniform3fv(u.uTintA, scene.tints[0]);
    gl.uniform3fv(u.uTintB, scene.tints[1]);
    gl.uniform1i(u.uKind, 5);
    gl.uniform1i(u.uLabels, 1);
    gl.bindVertexArray(blockMesh.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, blockMesh.count, gl.UNSIGNED_SHORT, 0, blockCells.length / 4);
  }
};
