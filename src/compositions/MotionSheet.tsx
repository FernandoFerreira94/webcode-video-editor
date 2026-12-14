import React from 'react';
import { AbsoluteFill } from 'remotion';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { Text } from '../library/text/Text';
import { textIn, textLoop, textOut, type TextInId } from '../library/type/animate';

const COLS = 4;
const HEADER = 170;
const FOOTER = 330;
const SHRINK = 0.25;
/** Quadro em que a prancha deve ser fotografada: cedo o bastante para pegar a entrada no meio do caminho. */
export const MOTION_SHEET_FRAME = 8;

const Cell: React.FC<{ id: TextInId; width: number; height: number }> = ({ id, width, height }) => {
  const t = resolveTokens();
  return (
    <div style={{ width, height, position: 'relative', overflow: 'hidden', boxShadow: `inset 0 0 0 1px ${t.colors.bg}`, background: '#1a1a22' }}>
      <div style={{ position: 'absolute', width: 1080, height: (height - 44) / SHRINK, transform: `scale(${SHRINK})`, transformOrigin: '0 0' }}>
        <Text text="Texto *vivo*" style="limpo" size={150} position="center" enter={id} durationInFrames={90} />
      </div>
      <div style={{ position: 'absolute', left: 12, right: 12, bottom: 10, fontFamily: t.fonts.body, color: t.colors.text, fontWeight: 700, fontSize: 20 }}>
        {textIn[id].label}
      </div>
    </div>
  );
};

const Names: React.FC<{ title: string; labels: string[] }> = ({ title, labels }) => {
  const t = resolveTokens();
  return (
    <div style={{ fontFamily: t.fonts.body, marginBottom: 18 }}>
      <span style={{ color: t.colors.primary, fontWeight: 700, fontSize: 22, letterSpacing: 3, textTransform: 'uppercase' }}>
        {labels.length} {title}
      </span>
      <div style={{ color: t.colors.muted, fontWeight: 500, fontSize: 23, lineHeight: 1.35, marginTop: 4 }}>{labels.join(' · ')}</div>
    </div>
  );
};

/** Prancha das animações de texto: cada entrada congelada no meio do movimento, mais os nomes de saídas e movimentos. */
export const MotionSheet: React.FC = () => {
  const t = resolveTokens();
  const ids = (Object.keys(textIn) as TextInId[]).filter((id) => id !== 'nenhuma');
  const rows = Math.ceil(ids.length / COLS);
  const labels = (o: Record<string, { label: string }>, skip: string) =>
    Object.entries(o)
      .filter(([id]) => id !== skip)
      .map(([, d]) => d.label);
  return (
    <StyleProvider tokens={t}>
      <AbsoluteFill style={{ background: t.colors.bg }}>
        <div style={{ height: HEADER, padding: '48px 44px 0', fontFamily: t.fonts.body }}>
          <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 26, letterSpacing: 4, textTransform: 'uppercase' }}>Animações de texto</div>
          <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 54, letterSpacing: '-0.03em' }}>{ids.length} entradas, no meio do movimento</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {ids.map((id) => (
            <Cell key={id} id={id} width={1080 / COLS} height={(1920 - HEADER - FOOTER) / rows} />
          ))}
        </div>
        <div style={{ padding: '26px 44px 0' }}>
          <Names title="saídas" labels={labels(textOut, 'nenhuma')} />
          <Names title="movimentos" labels={labels(textLoop, 'nenhum')} />
        </div>
      </AbsoluteFill>
    </StyleProvider>
  );
};
