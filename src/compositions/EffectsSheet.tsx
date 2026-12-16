import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { MotionBlurDefs } from '../library/core/motion-blur';
import { overlays } from '../library/registry';
import { brandItems } from '../library/brand';
import { brandTransitions } from '../library/brand/transitions';
import { transitions } from '../library/transitions';
import { cameraMoves } from '../library/camera';
import { ScreenFx, screenFxKinds } from '../library/graphics/ScreenFx';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { friendly } from '../../components/editor/ui';
import { Stage } from './Library';

export const effectsSheetPages = ['transicoes', 'camera', 'elementos', 'efeitos', 'bubbly', 'webcode'] as const;
export type EffectsSheetPage = (typeof effectsSheetPages)[number];

const HEADER = 130;
const LABEL = 34;

type Cell = {
  name: string;
  node: React.ReactNode;
  /** Só quando o nome se repete. */
  key?: string;
};

/** Miniatura: a tela inteira (1080x1920) reduzida para caber na célula. */
const Thumb: React.FC<{ cell: Cell; cols: number }> = ({ cell, cols }) => {
  const t = resolveTokens();
  const scale = 1 / cols;
  return (
    <div style={{ width: 1080 * scale, boxShadow: `inset 0 0 0 1px ${t.colors.bg}` }}>
      <div style={{ width: 1080 * scale, height: 1920 * scale, position: 'relative', overflow: 'hidden', background: t.colors.bg }}>
        <div style={{ position: 'absolute', width: 1080, height: 1920, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{cell.node}</div>
      </div>
      <div style={{ height: LABEL, lineHeight: `${LABEL}px`, padding: '0 8px', fontFamily: t.fonts.body, fontWeight: 700, fontSize: 19, color: t.colors.text, whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {cell.name}
      </div>
    </div>
  );
};

const useCells = (page: EffectsSheetPage): { title: string; cols: number; cells: Cell[] } => {
  const { fps, width, height } = useVideoConfig();
  const tokens = resolveTokens();
  if (page === 'bubbly' || page === 'webcode') {
    const ofBrand = ([name]: [string, unknown]) => name.toLowerCase().includes(page);
    // Só o primeiro quadro leva o nome, o mesmo do editor e sem repetir a marca ("WebCode: site" vira "site").
    const label = (name: string, i: number) => (i ? '' : friendly(name).replace(/^.*: /, ''));
    return {
      title: `quadros da ${page === 'bubbly' ? 'Bubbly' : 'WebCode'}`,
      cols: 8,
      cells: [
        // Cada item em quatro momentos: o que importa aqui é o movimento, não só o quadro parado.
        ...Object.entries(brandItems)
          .filter(ofBrand)
          .flatMap(([name, def]) => {
            const Comp = def.component;
            const Front = def.front;
            const duration = Math.round(def.defaultDuration * fps);
            return [0.12, 0.24, 0.42, 0.75].map((at, i) => ({
              key: `${name}-${i}`,
              name: label(name, i),
              node: (
                <AbsoluteFill>
                  <Stage style={{ opacity: 0.5 }} />
                  <Sequence from={-Math.round(duration * at)}>
                    <Comp {...def.schema.parse(def.example)} durationInFrames={duration} />
                    {Front ? <Front {...def.schema.parse(def.example)} durationInFrames={duration} /> : null}
                  </Sequence>
                </AbsoluteFill>
              ),
            }));
          }),
        ...Object.entries(brandTransitions)
          .filter(ofBrand)
          .flatMap(([name, def]) => {
            const Overlay = def.Overlay;
            return [0.2, 0.35, 0.5, 0.75].map((p, i) => ({
              key: `${name}-${i}`,
              name: label(name, i),
              node: (
                <AbsoluteFill>
                  <Stage />
                  {Overlay ? <Overlay p={p} props={{}} tokens={tokens} /> : null}
                </AbsoluteFill>
              ),
            }));
          }),
      ],
    };
  }
  if (page === 'transicoes') {
    // p = 0.4: um pouco antes do corte, quando o efeito já está quase no máximo.
    const p = 0.4;
    return {
      title: 'transições',
      cols: 7,
      cells: Object.entries(transitions).map(([name, def]) => {
        const props = def.schema.parse({});
        const Overlay = def.Overlay;
        return {
          name,
          node: (
            <AbsoluteFill>
              <MotionBlurDefs />
              <AbsoluteFill style={def.videoStyle ? def.videoStyle(p, props, { width, height }) : undefined}>
                <Stage />
              </AbsoluteFill>
              {Overlay ? <Overlay p={p} props={props} tokens={tokens} /> : null}
            </AbsoluteFill>
          ),
        };
      }),
    };
  }
  if (page === 'camera') {
    return {
      title: 'movimentos de câmera',
      cols: 6,
      cells: Object.entries(cameraMoves).map(([name, def]) => {
        const st = def.apply(10, 60, fps, def.schema.parse({}));
        return {
          name,
          node: (
            <AbsoluteFill style={{ transform: `translate(${st.x ?? 0}%, ${st.y ?? 0}%) scale(${st.scale ?? 1}) rotate(${st.rotate ?? 0}deg)` }}>
              <Stage />
            </AbsoluteFill>
          ),
        };
      }),
    };
  }
  if (page === 'efeitos') {
    return {
      title: 'efeitos de imagem',
      cols: 5,
      cells: screenFxKinds.map((kind) => ({
        name: kind,
        node: (
          <AbsoluteFill>
            <Stage />
            <Sequence from={-40}>
              <ScreenFx kind={kind} intensity={1} color="accent" durationInFrames={120} />
            </Sequence>
          </AbsoluteFill>
        ),
      })),
    };
  }
  return {
    title: 'elementos',
    cols: 6,
    cells: Object.entries(overlays)
      .filter(([name]) => name !== 'screenFx')
      .map(([name, def]) => {
        const Comp = def.component;
        const duration = Math.round(def.defaultDuration * fps);
        return {
          name,
          node: (
            <AbsoluteFill>
              <Stage style={{ opacity: 0.5 }} />
              {/* Fotografa a 60% da duração: a entrada já terminou e a saída ainda não começou. */}
              <Sequence from={-Math.round(duration * 0.6)}>
                <Comp {...def.schema.parse(def.example)} durationInFrames={duration} />
              </Sequence>
            </AbsoluteFill>
          ),
        };
      }),
  };
};

// As pranchas têm 1 quadro; o Sequence com início negativo adianta o relógio de cada célula.
/** Prancha de um bloco da biblioteca: todos os itens lado a lado, congelados no meio do efeito. */
export const EffectsSheet: React.FC<{ page: EffectsSheetPage }> = ({ page }) => {
  const t = resolveTokens();
  const { title, cols, cells } = useCells(page);
  return (
    <StyleProvider tokens={t}>
      <AbsoluteFill style={{ background: t.colors.surface }}>
        <div style={{ height: HEADER, padding: '34px 40px 0', fontFamily: t.fonts.body }}>
          <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 24, letterSpacing: 4, textTransform: 'uppercase' }}>Biblioteca</div>
          <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 50, letterSpacing: '-0.03em' }}>
            {cells.length} {title}
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {cells.map((cell) => (
            <Thumb key={cell.key ?? cell.name} cell={cell} cols={cols} />
          ))}
        </div>
      </AbsoluteFill>
    </StyleProvider>
  );
};
