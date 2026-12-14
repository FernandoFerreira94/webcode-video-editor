import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Project } from '../project/schema';
import { mapCuts, outputWords } from '../project/time';
import { placeTransform } from '../project/place';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { overlays as overlayRegistry } from '../library/registry';
import { transitions as transitionRegistry } from '../library/transitions';
import { cameraMoves, combineCamera } from '../library/camera';
import { KineticCaption } from '../library/text/KineticCaption';

const src = (s: string) => (/^https?:/.test(s) ? s : staticFile(s));

export type ReelProps = { project: Project };

/** Camada do vídeo bruto com cortes, câmera e transições aplicadas. */
const VideoLayer: React.FC<{ project: Project }> = ({ project }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const cuts = useMemo(() => mapCuts(project), [project]);

  const cam = combineCamera(
    project.camera
      .filter((c) => t >= c.start && t < c.end && cameraMoves[c.type])
      .map((c) =>
        cameraMoves[c.type].apply(
          frame - Math.round(c.start * fps),
          Math.round((c.end - c.start) * fps),
          fps,
          c.props,
        ),
      ),
  );

  const trStyles = project.transitions
    .filter((tr) => Math.abs(t - tr.at) <= tr.duration / 2 && transitionRegistry[tr.type]?.videoStyle)
    .map((tr) => {
      const p = (t - (tr.at - tr.duration / 2)) / tr.duration;
      return transitionRegistry[tr.type].videoStyle!(p, tr.props, { width, height });
    });
  const trTransform = trStyles.map((s) => s.transform).filter(Boolean).join(' ');
  const trFilter = trStyles.map((s) => s.filter).filter(Boolean).join(' ');

  if (!project.source) return null;
  return (
    <AbsoluteFill
      style={{
        transform: `${trTransform} translate(${cam.x}%, ${cam.y}%) scale(${cam.scale}) rotate(${cam.rotate}deg)`,
        filter: trFilter || undefined,
      }}
    >
      {cuts.map((c, i) => (
        <Sequence
          key={i}
          from={Math.round(c.outStart * fps)}
          durationInFrames={Math.max(1, Math.round((c.outEnd - c.outStart) * fps))}
        >
          <OffthreadVideo
            src={src(project.source!.src)}
            trimBefore={Math.round(c.start * fps)}
            muted={Boolean(project.voice.processedSrc)}
            volume={project.voice.volume}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const TransitionOverlays: React.FC<{ project: Project }> = ({ project }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tokens = resolveTokens(project.style.preset, project.style.overrides);
  return (
    <>
      {project.transitions
        .filter((tr) => Math.abs(t - tr.at) <= tr.duration / 2 && transitionRegistry[tr.type]?.Overlay)
        .map((tr) => {
          const Overlay = transitionRegistry[tr.type].Overlay!;
          const p = (t - (tr.at - tr.duration / 2)) / tr.duration;
          return <Overlay key={tr.id} p={p} props={tr.props} tokens={tokens} />;
        })}
    </>
  );
};

/** Composição principal: bruto + legenda + motion + transições + sons. */
export const Reel: React.FC<ReelProps> = ({ project }) => {
  const { fps } = useVideoConfig();
  const tokens = resolveTokens(project.style.preset, project.style.overrides);
  const words = useMemo(() => outputWords(project), [project]);
  const sortedOverlays = [...project.overlays].sort((a, b) => a.layer - b.layer);

  return (
    <StyleProvider tokens={tokens}>
      <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>
        <VideoLayer project={project} />

        {sortedOverlays.map((o) => {
          const def = overlayRegistry[o.type];
          if (!def) return null;
          const parsed = def.schema.safeParse(o.props);
          const props = parsed.success ? parsed.data : o.props;
          const duration = Math.max(1, Math.round((o.end - o.start) * fps));
          const Comp = def.component;
          return (
            <Sequence key={o.id} from={Math.round(o.start * fps)} durationInFrames={duration} name={`${o.type} · ${o.id}`}>
              {/* data-overlay-id: é por aqui que o editor acha o elemento para arrastar no vídeo */}
              <AbsoluteFill data-overlay-id={o.id} style={{ transform: placeTransform(o.place) }}>
                <Comp {...props} durationInFrames={duration} />
              </AbsoluteFill>
            </Sequence>
          );
        })}

        {project.captions.enabled && words.length > 0 ? (
          <KineticCaption
            words={words}
            maxWords={project.captions.maxWords}
            position={project.captions.position}
            uppercase={project.captions.uppercase}
            style={project.captions.style}
            highlight={project.captions.highlight}
            size={project.captions.size}
          />
        ) : null}

        <TransitionOverlays project={project} />

        {project.source && project.voice.processedSrc
          ? mapCuts(project).map((c, i) => (
              <Sequence
                key={`voice-${i}`}
                from={Math.round(c.outStart * fps)}
                durationInFrames={Math.max(1, Math.round((c.outEnd - c.outStart) * fps))}
                name="voz processada"
              >
                <Audio src={src(project.voice.processedSrc!)} trimBefore={Math.round(c.start * fps)} volume={project.voice.volume} />
              </Sequence>
            ))
          : null}

        {project.sfx.map((s) => (
          <Sequence key={s.id} from={Math.round(s.at * fps)} name={`sfx · ${s.id}`}>
            <Audio src={src(s.src)} volume={s.volume} />
          </Sequence>
        ))}
        {project.music ? <Audio src={src(project.music.src)} volume={project.music.volume} loop /> : null}
      </AbsoluteFill>
    </StyleProvider>
  );
};
