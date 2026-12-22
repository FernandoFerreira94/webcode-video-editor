import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { StyleTokens } from '../core/tokens';
import type { TransitionDef } from './index';

/**
 * Desenha qualquer transição entre duas imagens, seja ela de vídeo, por cima ou de tela inteira.
 * É o que as vitrines usam; o Reel tem o próprio caminho porque lá as cenas são o projeto inteiro.
 */
export const TransitionView: React.FC<{
  def: TransitionDef;
  p: number;
  props: any;
  tokens: StyleTokens;
  width: number;
  height: number;
  frames: number;
  before: React.ReactNode;
  after: React.ReactNode;
}> = ({ def, p, props, tokens, width, height, frames, before, after }) => {
  const { Scenes, Overlay } = def;
  if (Scenes) {
    return (
      <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>
        <Scenes {...{ p, props, tokens, width, height, frames, before, after }} />
      </AbsoluteFill>
    );
  }
  return (
    <>
      <AbsoluteFill style={def.videoStyle?.(p, props, { width, height })}>{p < 0.5 ? before : after}</AbsoluteFill>
      {Overlay ? <Overlay p={p} props={props} tokens={tokens} /> : null}
    </>
  );
};
