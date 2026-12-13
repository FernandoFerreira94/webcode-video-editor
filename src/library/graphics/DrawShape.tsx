import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { clamp01, ease, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const drawShapeSchema = z.object({
  shape: z.enum(['underline', 'circle', 'arrow', 'check', 'cross']).default('circle'),
  x: z.number().default(0.5).describe('Centro horizontal, 0 a 1'),
  y: z.number().default(0.5).describe('Centro vertical, 0 a 1'),
  size: z.number().default(0.5).describe('Largura relativa à tela, 0 a 1'),
  rotate: z.number().default(0),
  color: z.enum(['primary', 'accent', 'text']).default('accent'),
  strokeWidth: z.number().default(14),
  drawSeconds: z.number().default(0.6),
});

// Caminhos desenhados à mão num viewBox 200x200, com leve imperfeição proposital.
const paths: Record<z.infer<typeof drawShapeSchema>['shape'], string> = {
  underline: 'M10 120 C 60 110, 140 128, 190 112',
  circle: 'M100 22 C 160 18, 188 70, 182 108 C 176 158, 120 184, 84 178 C 36 170, 14 126, 22 84 C 30 46, 70 26, 112 28',
  arrow: 'M20 170 C 70 130, 110 90, 170 36 M120 34 L 172 32 L 166 86',
  check: 'M30 104 L 82 156 L 176 44',
  cross: 'M40 40 L 160 160 M160 40 L 40 160',
};

/** Rabisco desenhado na tela: sublinhado, círculo, seta, check ou X. */
export const DrawShape: React.FC<z.infer<typeof drawShapeSchema> & BaseMotionProps> = ({
  shape = 'circle',
  x = 0.5,
  y = 0.5,
  size = 0.5,
  rotate = 0,
  color = 'accent',
  strokeWidth = 14,
  drawSeconds = 0.6,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const t = useTokens();
  const { fps, width: videoWidth } = useVideoConfig();
  const p = interpolate(frame, [0, drawSeconds * fps], [0, 1], { ...clamp01, easing: ease.out });
  const pOut = exit(frame, durationInFrames, 8);
  const width = videoWidth * size;

  return (
    <AbsoluteFill>
      <svg
        viewBox="0 0 200 200"
        style={{
          position: 'absolute',
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width,
          height: width,
          transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
          overflow: 'visible',
          opacity: 1 - pOut,
        }}
      >
        <path
          d={paths[shape]}
          fill="none"
          stroke={t.colors[color]}
          strokeWidth={strokeWidth * (200 / width) * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
        />
      </svg>
    </AbsoluteFill>
  );
};
