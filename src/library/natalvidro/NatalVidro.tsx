import React, { useCallback } from 'react';
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { Bolha, type BolhaMood } from '../brand/Bolha';
import { GlCanvas, type DrawGl, type GlScope } from '../core/gl';
import type { BaseMotionProps } from '../core/style-context';
import { useFonts } from '../natal3d/Natal3D';
import { target } from '../natal3d/render';
import { compile } from '../objeto3d/render';
import { clamp, lin } from '../objeto3d/timeline';
import { fontFamily } from '../type/fonts';
import { BACK_FS, FINISH_FS, FRONT_FS, GLASS_FS } from './shaders';
import { at, bolhaAt, DROP, DURATION, isTalking, PILL, SIGN, signAt, uniformsAt } from './timeline';
import { wordStack } from './words';

export const natalVidroSchema = z.object({
  first: z.string().default('Neste|Natal,').describe('Primeira frase, na abertura; | quebra a linha'),
  second: z.string().default('que sobre|tempo').describe('Segunda frase (1,9 s)'),
  third: z.string().default('pra quem|você ama').describe('Terceira frase (3,75 s)'),
  wish: z.string().default('Feliz|Natal').describe('Frase da virada, quando a bola estoura (7,5 s)'),
  sign: z.string().default('Com carinho, equipe Bubbly').describe('Assinatura na placa de vidro (10,3 s)'),
  talk: z.boolean().default(false).describe('A mascote mexe a boca no tempo da fala voz/natal/desejamos.mp3, que entra em 6,66 s'),
});

type Props = z.infer<typeof natalVidroSchema> & BaseMotionProps;

/** As etapas da imagem: luzes do fundo → vidro por cima delas → acabamento. A frente da bola sai à parte, por cima da mascote. */
const paint = ({ gl, memo }: GlScope, w: number, h: number, t: number, phrases: string[], front: boolean) => {
  const vao = memo('natalvidro:vao', () => gl.createVertexArray());
  const pass = (id: string, source: string, to: WebGLFramebuffer | null, textures: Record<string, [number, WebGLTexture]> = {}) => {
    const { prog, set } = memo(`natalvidro:${id}`, () => compile(gl, source));
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.useProgram(prog);
    Object.entries(textures).forEach(([name, [kind, tex]], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(kind, tex);
      set(name, unit);
    });
    set('uRes', [w, h]);
    for (const [key, value] of Object.entries(uniformsAt(t))) set(key, value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const levels = (tex: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(vao);
  if (front) pass('front', FRONT_FS, null);
  else {
    const back = memo(`natalvidro:back:${w}x${h}`, () => target(gl, w, h));
    const sum = memo(`natalvidro:sum:${w}x${h}`, () => target(gl, w, h));
    const words = memo(`natalvidro:words:${phrases.join('/')}`, () => wordStack(gl, phrases));
    pass('back', BACK_FS, back.fbo);
    levels(back.tex);
    pass('glass', GLASS_FS, sum.fbo, { uBack: [gl.TEXTURE_2D, back.tex], uWords: [gl.TEXTURE_2D_ARRAY, words] });
    levels(sum.tex);
    pass('finish', FINISH_FS, null, { uSum: [gl.TEXTURE_2D, sum.tex] });
  }
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE0);
};

const moodAt = (t: number, talk: boolean): BolhaMood => {
  if (t < DROP - 0.45) return t > at(2, 2) && t < at(3) ? 'feliz' : 'normal';
  if (t < DROP) return talk ? 'normal' : 'surpresa';
  if (t < DROP + 1.4) return 'feliz';
  if (t > at(6) && t < at(6, 2.4)) return 'piscadinha';
  return t > at(7) ? 'feliz' : 'normal';
};

export const NatalVidro: React.FC<Props> = ({ first, second, third, wish, sign, talk }) => {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const ready = useFonts();
  // Na prévia, menos da metade do tamanho: o suficiente para tocar sem engasgar.
  const quality = getRemotionEnvironment().isRendering ? 1 : 0.4;
  const [w, h] = [Math.round(width * quality), Math.round(height * quality)];
  const key = [first, second, third, wish].join('\n');
  const behind = useCallback<DrawGl>((scope, cw, ch) => paint(scope, cw, ch, t, key.split('\n'), false), [t, key]);
  const front = useCallback<DrawGl>((scope, cw, ch) => paint(scope, cw, ch, t, [], true), [t]);
  const u = width / 1080;
  const b = bolhaAt(t);
  const mood = moodAt(t, talk);
  const s = signAt(t);
  if (!ready) return null;
  return (
    <AbsoluteFill style={{ background: '#0B0614', opacity: clamp((DURATION - t) / 0.25) }}>
      <GlCanvas width={w} height={h} draw={behind} style={{ width, height }} />
      <div
        style={{
          position: 'absolute',
          left: b.x * u,
          top: b.y * u,
          transform: `translate(-50%, -50%) rotate(${b.turn}deg) scale(${1 - b.squash}, ${1 + b.squash})`,
          transformOrigin: '50% 85%',
          filter: `drop-shadow(0 ${26 * u}px ${34 * u}px rgba(10,2,24,0.55))`,
        }}
      >
        <Bolha size={b.size * u} mood={mood} talking={talk && isTalking(t)} hat look={t < DROP ? [5 * Math.sin(t * 1.7), 3 + 2 * Math.sin(t * 1.1)] : [0, 0]} wobble={1.2} />
      </div>
      <GlCanvas width={w} height={h} draw={front} style={{ width, height, mixBlendMode: 'screen' }} />
      {s > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: height / 2 - (PILL.y - 0.25 * (1 - s)) * (width / 2),
            transform: `translateY(-54%) scale(${0.8 + 0.2 * Math.min(1, s)})`,
            textAlign: 'center',
            fontFamily: fontFamily('quicksand'),
            fontWeight: 700,
            fontSize: 45 * u,
            letterSpacing: '-0.01em',
            color: '#FFFFFF',
            textShadow: `0 ${2 * u}px ${14 * u}px rgba(20,4,40,0.6)`,
            opacity: lin(t, SIGN + 0.12, SIGN + 0.4),
          }}
        >
          {sign}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
