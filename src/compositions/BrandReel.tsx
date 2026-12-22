import React from 'react';
import { AbsoluteFill, Freeze, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { brandItems } from '../library/brand';
import { brandTransitions } from '../library/brand/transitions';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { FRAMES } from '../library/scenes/base';
import { Stage } from './Library';

type Shot = { seconds: number; items: [type: string, props: Record<string, unknown>][] };

/** Vitrine das coleções das marcas, na ordem em que entrariam num vídeo de verdade. */
const SHOTS: Shot[] = [
  { seconds: 3.6, items: [['bubblyLogo', {}]] },
  { seconds: 3.6, items: [['sceneBubbly', {}], ['bubblyTitle', { text: 'Sem *caos*', color: 'roxo', y: 0.1 }]] },
  { seconds: 4, items: [['bubblyAgenda', brandItems.bubblyAgenda.example]] },
  { seconds: 2.8, items: [['bubblyMascot', { text: 'Já anotei na agenda!', mood: 'feliz' }]] },
  { seconds: 2.6, items: [['bubblyMascot', { text: 'Deixa eu ver…', mood: 'pensando', entrance: 'espiar', side: 'right', y: 0.55 }]] },
  { seconds: 2.8, items: [['bubblyMascot', { text: 'Cliente nova!', mood: 'surpresa', entrance: 'estouro' }]] },
  { seconds: 3.8, items: [['webcodeLogo', {}]] },
  { seconds: 3.6, items: [['sceneWebcode', {}], ['webcodeTitle', { text: 'Sistema|*sob medida*', label: 'feito para o seu negócio', y: 0.15 }]] },
  { seconds: 4.2, items: [['webcodeWindow', {}]] },
];
/** Transições: em que corte (índice do trecho que entra) cada uma aparece. */
const CUTS: Record<number, string> = { 2: 'bubblyPop', 8: 'webcodeGate' };
const TRANSITION_SECONDS = 0.9;

const startOf = (i: number) => SHOTS.slice(0, i).reduce((sum, s) => sum + s.seconds, 0);
export const BRAND_REEL_SECONDS = startOf(SHOTS.length);

const ShotView: React.FC<{ shot: Shot; frames: number }> = ({ shot, frames }) => {
  const { width, height } = useVideoConfig();
  const parsed = shot.items.map(([type, props]) => ({ def: brandItems[type], props: brandItems[type].schema.parse(props) }));
  const scene = parsed.find((x) => x.def.scene);
  const f = FRAMES.cartao;
  return (
    <AbsoluteFill>
      {scene ? (
        <>
          <scene.def.component {...scene.props} durationInFrames={frames} />
          <div style={{ position: 'absolute', left: width * f.x, top: height * f.y, width: width * f.w, height: height * f.h, borderRadius: f.radius, overflow: 'hidden' }}>
            <Stage />
          </div>
          {scene.def.front ? <scene.def.front {...scene.props} durationInFrames={frames} /> : null}
        </>
      ) : (
        <Stage style={{ opacity: 0.55 }} />
      )}
      {parsed.filter((x) => !x.def.scene).map(({ def: { component: Comp }, props }, i) => (
        <Comp key={i} {...props} durationInFrames={frames} />
      ))}
    </AbsoluteFill>
  );
};

/** `into` é o índice do trecho que entra: as transições de tela inteira redesenham ele e o anterior. */
const Transition: React.FC<{ name: string; frames: number; into: number }> = ({ name, frames, into }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const def = brandTransitions[name];
  const common = { p: (frame + 0.5) / frames, props: def.schema.parse({}), tokens: resolveTokens() };
  const shot = (i: number, at: (length: number) => number) => {
    const length = Math.round(SHOTS[i].seconds * fps);
    return (
      <Freeze frame={at(length)}>
        <ShotView shot={SHOTS[i]} frames={length} />
      </Freeze>
    );
  };
  if (def.Scenes) {
    const passed = Math.round(frame - frames / 2);
    return <def.Scenes {...common} {...{ width, height, frames }} before={shot(into - 1, (n) => n - 1 + Math.min(0, passed))} after={shot(into, () => Math.max(0, passed))} />;
  }
  return def.Overlay ? <def.Overlay {...common} /> : null;
};

export const BrandReel: React.FC = () => {
  const { fps } = useVideoConfig();
  const tokens = resolveTokens();
  const at = (seconds: number) => Math.round(seconds * fps);
  return (
    <StyleProvider tokens={tokens}>
      <AbsoluteFill style={{ background: tokens.colors.bg }}>
        {SHOTS.map((shot, i) => (
          <Sequence key={i} from={at(startOf(i))} durationInFrames={at(shot.seconds)}>
            <ShotView shot={shot} frames={at(shot.seconds)} />
          </Sequence>
        ))}
        {Object.entries(CUTS).map(([i, name]) => (
          <Sequence key={name} from={at(startOf(Number(i)) - TRANSITION_SECONDS / 2)} durationInFrames={at(TRANSITION_SECONDS)}>
            <Transition name={name} frames={at(TRANSITION_SECONDS)} into={Number(i)} />
          </Sequence>
        ))}
      </AbsoluteFill>
    </StyleProvider>
  );
};
