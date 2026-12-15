import React from 'react';
import { Composition } from 'remotion';
import { Reel, type ReelProps } from './compositions/Reel';
import { Library, SLOT_SECONDS, librarySlots } from './compositions/Library';
import { TypeSheet, typeSheetPages } from './compositions/TypeSheet';
import { MotionSheet } from './compositions/MotionSheet';
import { EffectsSheet, effectsSheetPages } from './compositions/EffectsSheet';
import { TypeMotion, TYPE_MOTION_SLOT, typeMotionDemos } from './compositions/TypeMotion';
import { CaptionDemo, CAPTION_SLOT, captionDemos } from './compositions/CaptionDemo';
import { BRAND_REEL_SECONDS, BrandReel } from './compositions/BrandReel';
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
      {Array.from({ length: typeSheetPages }, (_, page) => (
        <Composition
          key={page}
          id={page ? `Tipografia${page + 1}` : 'Tipografia'}
          component={TypeSheet}
          defaultProps={{ page }}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={1}
        />
      ))}
      {effectsSheetPages.map((page) => (
        <Composition
          key={page}
          id={`Prancha-${page}`}
          component={EffectsSheet}
          defaultProps={{ page }}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={1}
        />
      ))}
      <Composition id="Animacoes" component={MotionSheet} width={1080} height={1920} fps={30} durationInFrames={30} />
      <Composition
        id="TextoAnimado"
        component={TypeMotion}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={typeMotionDemos.length * TYPE_MOTION_SLOT}
      />
      <Composition
        id="Marcas"
        component={BrandReel}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={Math.round(BRAND_REEL_SECONDS * 30)}
      />
      <Composition
        id="Legendas"
        component={CaptionDemo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={captionDemos.length * CAPTION_SLOT}
      />
    </>
  );
};
