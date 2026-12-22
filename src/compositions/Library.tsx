import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { MotionBlurDefs } from '../library/core/motion-blur';
import { overlays } from '../library/registry';
import { transitions } from '../library/transitions';
import { TransitionView } from '../library/transitions/View';
import { cameraMoves } from '../library/camera';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';

export const SLOT_SECONDS = 2.5;

const Label: React.FC<{ group: string; name: string; description: string }> = ({ group, name, description }) => {
  const t = resolveTokens();
  return (
    <div style={{ position: 'absolute', bottom: 90, left: 70, right: 70, fontFamily: t.fonts.body }}>
      <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 30, letterSpacing: 4, textTransform: 'uppercase' }}>
        {group}
      </div>
      <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 56 }}>{name}</div>
      <div style={{ color: t.colors.muted, fontWeight: 500, fontSize: 32, marginTop: 8 }}>{description}</div>
    </div>
  );
};

/** Fundo xadrez/gradiente que deixa visível o efeito de transições e câmera. */
export const Stage: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <AbsoluteFill
    style={{
      background:
        'radial-gradient(circle at 50% 35%, #3a3a46 0%, #15151c 55%), repeating-linear-gradient(45deg, #1d1d25 0 40px, #23232c 40px 80px)',
      ...style,
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '36%',
        width: 360,
        height: 360,
        borderRadius: '50%',
        background: 'linear-gradient(180deg,#d9b49a,#a9785c)',
        transform: 'translate(-50%,-50%)',
      }}
    />
  </AbsoluteFill>
);

/** O mesmo palco em outra cor: a cena de depois do corte nas vitrines de transição. */
export const SecondStage: React.FC = () => (
  <Stage style={{ background: 'radial-gradient(circle at 50% 35%, #2f7f8f 0%, #0c2a38 60%)' }} />
);

export const librarySlots = () => [
  ...Object.entries(overlays).map(([name, d]) => ({ kind: 'overlay' as const, name, d })),
  ...Object.entries(transitions).map(([name, d]) => ({ kind: 'transition' as const, name, d })),
  ...Object.entries(cameraMoves).map(([name, d]) => ({ kind: 'camera' as const, name, d })),
];

/** Vitrine: mostra cada item da biblioteca em sequência, com nome e quando usar. */
export const Library: React.FC = () => {
  const { fps } = useVideoConfig();
  const slot = Math.round(SLOT_SECONDS * fps);
  const tokens = resolveTokens();

  return (
    <StyleProvider tokens={tokens}>
      <AbsoluteFill style={{ background: tokens.colors.bg }}>
        {librarySlots().map((s, i) => (
          <Sequence key={s.name} from={i * slot} durationInFrames={slot} name={`${s.kind} · ${s.name}`}>
            <SlotContent slot={s} slotFrames={slot} />
          </Sequence>
        ))}
      </AbsoluteFill>
    </StyleProvider>
  );
};

const SlotContent: React.FC<{ slot: ReturnType<typeof librarySlots>[number]; slotFrames: number }> = ({ slot, slotFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tokens = resolveTokens();

  if (slot.kind === 'overlay') {
    const def = slot.d;
    const props = def.schema.parse(def.example);
    const Comp = def.component;
    return (
      <AbsoluteFill>
        <Stage style={{ opacity: 0.5 }} />
        <Comp {...props} durationInFrames={slotFrames} />
        <Label group={def.category} name={slot.name} description={def.description} />
      </AbsoluteFill>
    );
  }

  if (slot.kind === 'transition') {
    const def = slot.d;
    const props = def.schema.parse({});
    const frames = Math.round(fps * (def.defaultDuration ?? 0.5));
    const p = Math.min(1, Math.max(0, (frame - slotFrames * 0.3) / frames));
    return (
      <AbsoluteFill>
        <MotionBlurDefs />
        <TransitionView {...{ def, p, props, tokens, width, height, frames }} before={<Stage />} after={<SecondStage />} />
        <Label group="transição" name={slot.name} description={def.description} />
      </AbsoluteFill>
    );
  }

  const def = slot.d;
  const props = def.schema.parse({});
  const st = def.apply(frame, slotFrames, fps, props);
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translate(${st.x ?? 0}%, ${st.y ?? 0}%) scale(${st.scale ?? 1}) rotate(${st.rotate ?? 0}deg)`,
        }}
      >
        <Stage />
      </AbsoluteFill>
      <Label group="câmera" name={slot.name} description={def.description} />
    </AbsoluteFill>
  );
};
