import React, { createContext, useContext, useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Freeze,
  OffthreadVideo,
  Sequence,
  getRemotionEnvironment,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Overlay, Project } from '../project/schema';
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

/**
 * Na cópia de antes do corte, o que terminaria junto com ele fica parado desde `from` (quadro em que a transição
 * começa). Sem isto o elemento sairia sozinho nos últimos quadros e a transição levaria embora uma tela vazia.
 */
const HoldContext = createContext<{ from: number; cut: number } | null>(null);
/** Folga, em quadros, para um elemento contar como terminado no corte. */
const HOLD_SLACK = 2;
const holdsAt = (hold: { cut: number } | null, end: number, fps: number) => hold !== null && Math.abs(Math.round(end * fps) - hold.cut) <= HOLD_SLACK;

/** Camada do vídeo bruto com cortes, câmera e transições aplicadas. Com `cutout`, a mesma imagem sem o fundo e sem som. */
const VideoLayer: React.FC<{ project: Project; cutout?: boolean }> = ({ project, cutout = false }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const cuts = useMemo(() => mapCuts(project), [project]);
  const copy = useContext(CopyContext);
  const hold = useContext(HoldContext);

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
  // O cenário que acaba no corte não solta o vídeo antes da hora: o encaixe viaja com a cena.
  const held = hold && sceneList(project).some((o) => holdsAt(hold, o.end, fps));
  const f = videoFrame(project, held ? Math.min(t, hold.from / fps) : t);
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

/** Troca feita por uma transição de tela inteira: ela já é a passagem, então o cenário novo entra pronto. */
const swappedByScreen = (project: Project, at: number) =>
  project.transitions.some((tr) => transitionRegistry[tr.type]?.Scenes && Math.abs(tr.at - at) <= 0.05);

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
        const next = list[i + 1];
        const tail = side === 'back' && joined(o, next) && !swappedByScreen(project, next.start) ? HANDOFF : 0;
        return (
          <Sequence key={o.id} from={Math.round(o.start * fps)} durationInFrames={duration + tail} name={`${o.type} · ${o.id}`}>
            <SceneReveal active={side === 'back' && joined(list[i - 1], o) && !swappedByScreen(project, o.start)}>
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

/** Elemento da tela, dentro da sua janela de tempo. */
const OverlayItem: React.FC<{ overlay: Overlay }> = ({ overlay: o }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const hold = useContext(HoldContext);
  const def = overlayRegistry[o.type];
  if (!def) return null;
  const parsed = def.schema.safeParse(o.props);
  const props = parsed.success ? parsed.data : o.props;
  const start = Math.round(o.start * fps);
  const duration = Math.max(1, Math.round((o.end - o.start) * fps));
  const Comp = def.component;
  const held = holdsAt(hold, o.end, fps) && frame > hold!.from;
  const item = (
    <Sequence from={start} durationInFrames={duration} name={`${o.type} · ${o.id}`}>
      {/* data-overlay-id: é por aqui que o editor acha o elemento para arrastar no vídeo */}
      <AbsoluteFill data-overlay-id={o.id} style={{ transform: placeTransform(o.place) }}>
        <Comp {...props} durationInFrames={duration} />
      </AbsoluteFill>
    </Sequence>
  );
  return hold ? <Freeze frame={Math.max(start, hold.from)} active={held}>{item}</Freeze> : item;
};

/** No editor, as cópias são montadas um pouco antes da transição, invisíveis, para o vídeo delas já estar carregado. */
const PREMOUNT_SECONDS = 0.8;

/**
 * Transições que mexem na tela inteira (`Scenes`). A tela original continua montada, só invisível, para o vídeo
 * não recarregar e o som não falhar; a transição desenha uma cópia de cada lado do corte.
 * A cópia de antes corre até o último quadro dela e para; a de depois espera no primeiro quadro e corre a partir do corte.
 */
const ScreenTransition: React.FC<{ project: Project; layersAt: (frame: number) => SceneLayer[]; children: React.ReactNode }> = ({ project, layersAt, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const tokens = resolveTokens(project.style.preset, project.style.overrides);
  const early = project.source && !getRemotionEnvironment().isRendering ? PREMOUNT_SECONDS : 0;
  const full = project.transitions.filter((x) => transitionRegistry[x.type]?.Scenes);
  const active = full.find((x) => Math.abs(t - x.at) <= x.duration / 2);
  const tr = active ?? full.find((x) => t < x.at && t >= x.at - x.duration / 2 - early);
  let copies: React.ReactNode = null;
  if (tr) {
    const { Scenes: Draw, schema } = transitionRegistry[tr.type];
    const parsed = schema.safeParse(tr.props);
    const cut = Math.round(tr.at * fps);
    const frames = tr.duration * fps;
    const opens = Math.max(0, Math.ceil(cut - frames / 2));
    // Em planos, com a mesma regra de tempo das telas inteiras: a lista vem do quadro mostrado; o plano corre ou espera.
    const layers = (at: number, stop: number, frozen: boolean) => layersAt(at).map(({ key, node }) => ({ key, node: <Freeze frame={stop} active={frozen}>{node}</Freeze> }));
    const last = Math.max(0, cut - 1);
    const hold = { from: opens, cut };
    const side = (at: number, frozen: boolean) => (
      <Freeze frame={at} active={frozen}>
        <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>{children}</AbsoluteFill>
      </Freeze>
    );
    copies = Draw ? (
      <CopyContext.Provider value>
        <AbsoluteFill key={tr.id} style={{ background: tokens.colors.bg, overflow: 'hidden', visibility: active ? undefined : 'hidden' }}>
          <Draw
            // Medido em quadros a partir do corte: o pico da velocidade cai no quadro em que a imagem troca.
            p={Math.min(1, Math.max(0, 0.5 + (frame - cut) / frames))}
            props={parsed.success ? parsed.data : tr.props}
            tokens={tokens}
            width={width}
            height={height}
            frames={frames}
            before={
              // Enquanto espera, fica parada no quadro em que vai entrar: vídeo já no ponto e sem redesenhar a cada quadro.
              <HoldContext.Provider value={hold}>
                {active ? side(last, frame >= cut) : side(opens, true)}
              </HoldContext.Provider>
            }
            after={side(cut, frame < cut)}
            beforeLayers={(active ? layers(Math.min(frame, last), last, frame >= cut) : layers(opens, opens, true)).map(({ key, node }) => ({ key, node: <HoldContext.Provider value={hold}>{node}</HoldContext.Provider> }))}
            afterLayers={layers(Math.max(frame, cut), cut, frame < cut)}
          />
        </AbsoluteFill>
      </CopyContext.Provider>
    ) : null;
  }
  return (
    <>
      <AbsoluteFill style={{ visibility: active ? 'hidden' : undefined }}>{children}</AbsoluteFill>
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
              .map((o) => ({ key: o.id, node: <OverlayItem overlay={o} /> })),
          ]}
        >
        <Stage project={project} />

        {sortedOverlays.map((o) => (
          <OverlayItem key={o.id} overlay={o} />
        ))}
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
