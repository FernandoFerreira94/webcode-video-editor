import React, { useCallback } from 'react';
import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { GlCanvas, type DrawGl } from '../core/gl';
import type { BaseMotionProps } from '../core/style-context';
import { clamp } from '../objeto3d/timeline';
import { DURATION, stateAt } from './equipe';
import { useFonts } from './Natal3D';
import { drawNatal } from './render';

export const equipeNatalSchema = z.object({});

/** Fundo 3D do story de Natal. O texto fica de fora, em elementos de vidro por cima. */
export const EquipeNatal: React.FC<z.infer<typeof equipeNatalSchema> & BaseMotionProps> = () => {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const ready = useFonts();
  const final = getRemotionEnvironment().isRendering;
  const [w, h] = final ? [width, height] : [Math.round(width * 0.4), Math.round(height * 0.4)];
  const draw = useCallback<DrawGl>((scope, cw, ch) => drawNatal(scope, cw, ch, { time: t, fps, samples: final ? 10 : 1, fade: 1, stateAt }), [t, fps, final]);
  return (
    <AbsoluteFill style={{ background: '#1A0F45' }}>
      <AbsoluteFill style={{ opacity: clamp((DURATION - t) / 0.3) }}>
        {ready ? <GlCanvas width={w} height={h} draw={draw} style={{ width, height }} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
