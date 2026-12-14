import React from 'react';
import { Composition } from 'remotion';
import { Reel, type ReelProps } from './compositions/Reel';
import { Library, SLOT_SECONDS, librarySlots } from './compositions/Library';
import { projectSchema } from './project/schema';
import { outputDuration } from './project/time';
import demo from '../projects/demo/project.json';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Reel"
        component={Reel}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={150}
        defaultProps={{ project: projectSchema.parse(demo) } as ReelProps}
        calculateMetadata={async ({ props }) => {
          // Valida e completa o projeto (defaults do schema) antes de renderizar.
          const project = projectSchema.parse((props as ReelProps).project);
          return {
            props: { project },
            fps: project.meta.fps,
            width: project.meta.width,
            height: project.meta.height,
            durationInFrames: Math.max(1, Math.round(outputDuration(project) * project.meta.fps)),
          };
        }}
      />
      <Composition
        id="Library"
        component={Library}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={Math.round(librarySlots().length * SLOT_SECONDS * 30)}
      />
    </>
  );
};
