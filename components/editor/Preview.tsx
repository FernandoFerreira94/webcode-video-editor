import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { cameraMoves } from '../../src/library/camera';
import { MotionBlurDefs } from '../../src/library/core/motion-blur';
import { StyleProvider } from '../../src/library/core/style-context';
import { resolveTokens } from '../../src/library/core/tokens';
import { overlays } from '../../src/library/registry';
import { FRAMES } from '../../src/library/scenes/base';
import { transitions } from '../../src/library/transitions';

export type PreviewKind = 'overlay' | 'transition' | 'camera';

/** 4:5 em vez de 9:16: o card fica baixo o bastante para caber vários na tela. */
export const PREVIEW = { width: 1080, height: 1350, fps: 30 };

const tokens = resolveTokens();

// A transição real dura 0,4 s; aqui um pouco mais, com respiro antes e depois, para dar para ver.
const TRANSITION = { rest: 32, start: 14, length: 22 };
const transitionFrames = (type: string) => {
  const own = transitions[type].defaultDuration;
  return own ? Math.round(own * 1.4 * PREVIEW.fps) : TRANSITION.length;
};
const CAMERA_FRAMES = 60;

/** Duração da prévia e o quadro em que ela fica parada (o efeito no meio do caminho, já reconhecível). */
export const previewTiming = (kind: PreviewKind, type: string) => {
  if (kind === 'transition') {
    const length = transitionFrames(type);
    // Nas de tela inteira o meio do caminho, com as duas cenas à vista, é o que as distingue.
    return { durationInFrames: TRANSITION.rest + length, poster: TRANSITION.start + Math.round(length * (transitions[type].Scenes ? 0.42 : 0.25)) };
  }
  const durationInFrames = kind === 'camera' ? CAMERA_FRAMES : Math.round(overlays[type].defaultDuration * PREVIEW.fps);
  return { durationInFrames, poster: Math.round(durationInFrames * 0.6) };
};

/** Faz o papel do vídeo gravado: alguém de frente para a câmera. `second` é o trecho depois do corte. */
const Person: React.FC<{ second?: boolean; cutout?: boolean }> = ({ second = false, cutout = false }) => {
  const [wall, floor, shirt] = second ? ['#3f6f8f', '#20394b', '#f2efe9'] : ['#7b6a5c', '#3d332c', '#2c3c52'];
  return (
    <svg viewBox="0 0 1080 1350" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
      {cutout ? null : (
        <>
          <rect width="1080" height="1350" fill={wall} />
          <rect y="930" width="1080" height="420" fill={floor} />
          <rect x={second ? 90 : 730} y="150" width="260" height="330" rx="18" fill="#fff" opacity=".18" />
        </>
      )}
      <path d="M170 1350c0-270 150-400 370-400s370 130 370 400z" fill={shirt} />
      <rect x="460" y="760" width="160" height="240" rx="80" fill="#b98a6c" />
      <ellipse cx="540" cy="600" rx="190" ry="235" fill="#d3a484" />
      <path d="M342 590c-22-190 70-290 198-290s220 100 198 290c-30-110-80-150-198-150s-168 40-198 150z" fill="#2a1f1a" />
      <circle cx="468" cy="610" r="17" fill="#2a1f1a" />
      <circle cx="612" cy="610" r="17" fill="#2a1f1a" />
      <path d="M470 715q70 56 140 0" fill="none" stroke="#7d4a36" strokeWidth="15" strokeLinecap="round" />
    </svg>
  );
};

const OverlayPreview: React.FC<{ type: string }> = ({ type }) => {
  const { durationInFrames } = useVideoConfig();
  const def = overlays[type];
  const props = def.schema.parse(def.example);
  const Comp = def.component;
  if (!def.scene) {
    return (
      <>
        <Person />
        {/* Escurece a pessoa para o elemento ler num card pequeno; efeito de imagem precisa dela como é. */}
        {def.category === 'efeito' ? null : <AbsoluteFill style={{ background: 'rgba(11,11,15,.74)' }} />}
        <Comp {...props} durationInFrames={durationInFrames} />
      </>
    );
  }
  const f = FRAMES[props.video as keyof typeof FRAMES];
  const Front = def.front;
  // As medidas são frações da tela 9:16; em 4:5 o círculo viraria uma pílula.
  const h = props.video === 'circulo' ? (f.w * PREVIEW.width) / PREVIEW.height : f.h;
  return (
    <>
      <Comp {...props} durationInFrames={durationInFrames} />
      <div
        style={{
          position: 'absolute',
          left: `${f.x * 100}%`,
          top: `${(f.y + (f.h - h) / 2) * 100}%`,
          width: `${f.w * 100}%`,
          height: `${h * 100}%`,
          borderRadius: f.radius,
          overflow: 'hidden',
        }}
      >
        <Person cutout={props.video === 'recorte'} />
      </div>
      {Front ? <Front {...props} durationInFrames={durationInFrames} /> : null}
    </>
  );
};

const TransitionPreview: React.FC<{ type: string }> = ({ type }) => {
  const frame = useCurrentFrame();
  const def = transitions[type];
  const props = def.schema.parse({});
  const frames = transitionFrames(type);
  const p = (frame - TRANSITION.start) / frames;
  // Fora da janela o Reel também não aplica nada.
  const on = p >= 0 && p <= 1;
  const Overlay = def.Overlay;
  const Scenes = def.Scenes;
  if (on && Scenes) {
    return (
      <>
        <MotionBlurDefs />
        <Scenes p={p} props={props} tokens={tokens} width={PREVIEW.width} height={PREVIEW.height} frames={frames} before={<Person />} after={<Person second />} />
      </>
    );
  }
  return (
    <>
      <MotionBlurDefs />
      <AbsoluteFill style={on ? def.videoStyle?.(p, props, PREVIEW) : undefined}>
        <Person second={p >= 0.5} />
      </AbsoluteFill>
      {on && Overlay ? <Overlay p={p} props={props} tokens={tokens} /> : null}
    </>
  );
};

const CameraPreview: React.FC<{ type: string }> = ({ type }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const def = cameraMoves[type];
  const { x = 0, y = 0, scale = 1, rotate = 0 } = def.apply(frame, durationInFrames, fps, def.schema.parse({}));
  return (
    <AbsoluteFill style={{ transform: `translate(${x}%, ${y}%) scale(${scale}) rotate(${rotate}deg)` }}>
      <Person />
    </AbsoluteFill>
  );
};

/** Exemplo de um item da biblioteca, desenhado pelo mesmo componente que vai para o vídeo. */
export const Preview: React.FC<{ kind: PreviewKind; type: string }> = ({ kind, type }) => (
  <StyleProvider tokens={tokens}>
    <AbsoluteFill style={{ background: tokens.colors.bg, overflow: 'hidden' }}>
      {kind === 'overlay' ? <OverlayPreview type={type} /> : kind === 'transition' ? <TransitionPreview type={type} /> : <CameraPreview type={type} />}
    </AbsoluteFill>
  </StyleProvider>
);
