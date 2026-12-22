import React, { createContext, useContext, useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Freeze,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Project } from '../project/schema';
import { mapCuts, outputWords } from '../project/time';
import { musicDuck } from '../project/duck';
import { placeTransform } from '../project/place';
import { cutoutAt, isScene, joined, sceneList, videoFrame } from '../project/frame';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { ease } from '../library/core/motion';
import { MotionBlurDefs } from '../library/core/motion-blur';
import { overlays as overlayRegistry } from '../library/registry';
import { transitions as transitionRegistry, type SceneLayer } from '../library/transitions';
import { cameraMoves, combineCamera } from '../library/camera';
import { KineticCaption } from '../library/text/KineticCaption';

const src = (s: string) => (/^https?:/.test(s) ? s : staticFile(s));

export type ReelProps = { project: Project };

/** Verdadeiro nas cópias da tela feitas por uma transição: só a tela original dá som. */
const CopyContext = createContext(false);

/** Camada do vídeo bruto com cortes, câmera e transições aplicadas. Com `cutout`, a mesma imagem sem o fundo e sem som. */
const VideoLayer: React.FC<{ project: Project; cutout?: boolean }> = ({ project, cutout = false }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const cuts = useMemo(() => mapCuts(project), [project]);
  const copy = useContext(CopyContext);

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
  const f = videoFrame(project, t);
  const w = f.w * width;
  const h = f.h * height;
  // O vídeo cobre o quadro inteiro e desliza para deixar o rosto (focusY) no centro.
  const k = Math.max(f.w, f.h);
  const top = Math.min(0, Math.max(h - k * height, h / 2 - f.focusY * k * height));
  return (
    <div
      style={{
        position: 'absolute',
        left: f.x * width,
        top: f.y * height,
        width: w,
        height: h,
        borderRadius: f.radius,
        overflow: 'hidden',
        boxShadow: f.p ? `0 0 0 ${8 * f.p}px rgba(255,255,255,0.95), 0 ${40 * f.p}px ${110 * f.p}px rgba(0,0,0,0.65)` : undefined,
      }}
    >
      <div style={{ position: 'absolute', width: k * width, height: k * height, left: (w - k * width) / 2, top }}>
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
                src={src(cutout ? project.source!.cutoutSrc! : project.source!.src)}
                transparent={cutout}
                trimBefore={Math.round(c.start * fps)}
                muted={copy || cutout || Boolean(project.voice.processedSrc)}
                volume={project.voice.volume}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </Sequence>
          ))}
        </AbsoluteFill>
      </div>
    </div>
  );
};

/** Quadros a mais que um cenário fica por baixo do próximo, enquanto ele abre. */
const HANDOFF = 14;

/** Cenário emendado em outro abre em círculo por cima do anterior, em vez de trocar seco. */
const SceneReveal: React.FC<{ active: boolean; children: React.ReactNode }> = ({ active, children }) => {
  const frame = useCurrentFrame();
  const p = active ? interpolate(frame, [0, HANDOFF], [0, 1], { extrapolateRight: 'clamp', easing: ease.out }) : 1;
  return <AbsoluteFill style={{ clipPath: p < 1 ? `circle(${p * 120}% at 50% 50%)` : undefined }}>{children}</AbsoluteFill>;
};

/** Há uma transição de tela inteira neste instante? Ela já faz a troca, então o cenário novo não abre em círculo por baixo. */
const screenCutAt = (project: Project, at: number) =>
  project.transitions.some((tr) => transitionRegistry[tr.type]?.Scenes && Math.abs(tr.at - at) <= tr.duration / 2);

/** Cenários: `back` desenha atrás do vídeo; `front`, a parte que passa na frente dele. */
const Scenes: React.FC<{ project: Project; side: 'back' | 'front' }> = ({ project, side }) => {
  const { fps } = useVideoConfig();
  const list = sceneList(project);
  return (
    <>
      {list.map((o, i) => {
        const def = overlayRegistry[o.type];
        const Comp = side === 'back' ? def.component : def.front;
        if (!Comp) return null;
        const parsed = def.schema.safeParse(o.props);
        const duration = Math.max(1, Math.round((o.end - o.start) * fps));
        const tail = side === 'back' && joined(o, list[i + 1]) ? HANDOFF : 0;
        return (
          <Sequence key={o.id} from={Math.round(o.start * fps)} durationInFrames={duration + tail} name={`${o.type} · ${o.id}`}>
            <SceneReveal active={side === 'back' && joined(list[i - 1], o) && !screenCutAt(project, o.start)}>
              <Comp {...(parsed.success ? parsed.data : o.props)} durationInFrames={duration} />
            </SceneReveal>
          </Sequence>
        );
      })}
    </>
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

/**
 * Cenários e vídeo. Na troca de fundo, o vídeo original desce para trás do cenário (segue dando o som)
 * e o recorte fica na frente. A ordem muda por zIndex para o vídeo não ser desmontado.
 */
const Stage: React.FC<{ project: Project }> = ({ project }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cut = cutoutAt(project, frame / fps);
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      <AbsoluteFill style={{ zIndex: 1, opacity: cut.opacity }}>
        <Scenes project={project} side="back" />
      </AbsoluteFill>
      <AbsoluteFill style={{ zIndex: cut.active ? 0 : 2 }}>
        <VideoLayer project={project} />
      </AbsoluteFill>
      {cut.mounted ? (
        <AbsoluteFill style={{ zIndex: 2, opacity: cut.active ? 1 : 0 }}>
          <VideoLayer project={project} cutout />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ zIndex: 3 }}>
        <Scenes project={project} side="front" />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Os planos do palco num instante, do fundo para a frente, só os que têm imagem. Mesma ordem do `Stage`. */
const stageLayers = (project: Project, t: number): SceneLayer[] => {
  const cut = cutoutAt(project, t);
  const on = sceneList(project).filter((o) => t >= o.start && t < o.end);
  const layers: SceneLayer[] = [];
  if (on.length && cut.opacity > 0) layers.push({ key: 'cenario', node: <AbsoluteFill style={{ opacity: cut.opacity }}><Scenes project={project} side="back" /></AbsoluteFill> });
  if (project.source) layers.push({ key: 'video', node: <VideoLayer project={project} cutout={cut.active} /> });
  if (on.some((o) => overlayRegistry[o.type].front)) layers.push({ key: 'frente', node: <Scenes project={project} side="front" /> });
  return layers;
};

/**
 * Transições que mexem na tela inteira (`Scenes`). A tela original continua montada, só invisível, para o vídeo
 * não recarregar e o som não falhar; a transição desenha cópias congeladas de cada lado do corte.
 */
const ScreenTransition: React.FC<{ project: Project; layersAt: (frame: number) => SceneLayer[]; children: React.ReactNode }> = ({ project, layersAt, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const tokens = resolveTokens(project.style.preset, project.style.overrides);
  const tr = project.transitions.find((x) => Math.abs(t - x.at) <= x.duration / 2 && transitionRegistry[x.type]?.Scenes);
  let copies: React.ReactNode = null;
  if (tr) {
    const { Scenes: Draw, schema } = transitionRegistry[tr.type];
    const parsed = schema.safeParse(tr.props);
    const cut = Math.round(tr.at * fps);
    const beforeAt = Math.max(0, Math.min(frame, cut - 1));
    const afterAt = Math.max(frame, cut);
    const layers = (at: number) => layersAt(at).map(({ key, node }) => ({ key, node: <Freeze frame={at}>{node}</Freeze> }));
    const side = (at: number) => (
      <Freeze frame={at}>
        <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>{children}</AbsoluteFill>
      </Freeze>
    );
    copies = (
      <CopyContext.Provider value>
        <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>
          {Draw ? (
            <Draw
              p={(t - (tr.at - tr.duration / 2)) / tr.duration}
              props={parsed.success ? parsed.data : tr.props}
              tokens={tokens}
              width={width}
              height={height}
              before={side(beforeAt)}
              after={side(afterAt)}
              beforeLayers={layers(beforeAt)}
              afterLayers={layers(afterAt)}
            />
          ) : null}
        </AbsoluteFill>
      </CopyContext.Provider>
    );
  }
  return (
    <>
      <AbsoluteFill style={{ opacity: tr ? 0 : 1 }}>{children}</AbsoluteFill>
      {copies}
    </>
  );
};

/** Composição principal: bruto + legenda + motion + transições + sons. */
export const Reel: React.FC<ReelProps> = ({ project }) => {
  const { fps } = useVideoConfig();
  const tokens = resolveTokens(project.style.preset, project.style.overrides);
  const words = useMemo(() => outputWords(project), [project]);
  const sortedOverlays = project.overlays.filter((o) => !isScene(o)).sort((a, b) => a.layer - b.layer);
  const overlayNode = (o: Project['overlays'][number]) => {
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
  };

  return (
    <StyleProvider tokens={tokens}>
      <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>
        <MotionBlurDefs />
        <ScreenTransition
          project={project}
          layersAt={(at) => [
            ...stageLayers(project, at / fps),
            ...sortedOverlays
              .filter((o) => at >= Math.round(o.start * fps) && at < Math.round(o.end * fps))
              .map((o) => ({ key: o.id, node: overlayNode(o) })),
          ]}
        >
        <Stage project={project} />

        {sortedOverlays.map(overlayNode)}
        </ScreenTransition>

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
        {project.music ? (
          <Audio
            src={src(project.music.src)}
            volume={(f) => project.music!.volume * (project.music!.duck ? musicDuck(words, f / fps) : 1)}
            // "extend": f conta o vídeo todo; no padrão ele volta a zero a cada repetição da música.
            loopVolumeCurveBehavior="extend"
            loop
          />
        ) : null}
      </AbsoluteFill>
    </StyleProvider>
  );
};
