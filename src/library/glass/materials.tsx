import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { useTokens, type BaseMotionProps } from '../core/style-context';
import type { StyleTokens } from '../core/tokens';
import { alpha, isLight, sceneFields } from '../scenes/base';
import type { LiquidLook } from '../liquid/LiquidFilter';
import { fontFamily } from '../type/fonts';

/** Acabamentos do cartão e do mundo em volta dele. Cada um troca placa, letra, ícone e fundo juntos. */
export const glassThemes = ['escuro', 'claro', 'liquido', 'papel', 'neon', 'cartaz', 'argila'] as const;
export type GlassTheme = (typeof glassThemes)[number];
export const themeHelp =
  'Acabamento. escuro = vidro sobre vídeo; claro = vidro sobre fundo claro; liquido = vidro grosso que entorta o que está atrás, como no iPhone; papel = revista, com serifa; neon = linha acesa no preto, letra de código; cartaz = cor chapada, contorno grosso; argila = massinha arredondada';

type Css = React.CSSProperties;
export type Tone = {
  theme: GlassTheme;
  ink: string;
  soft: string;
  line: string;
  primary: string;
  accent: string;
  /** Verde e vermelho de alta e queda têm sentido próprio: não seguem a cor da marca. */
  up: string;
  down: string;
  /** Faixa de luz que cruza a placa na chegada; null = material sem reflexo. */
  sheen: string | null;
  panel: Css;
  /** Vidro que entorta o fundo, no lugar do desfoque liso de `panel`. */
  liquid?: LiquidLook;
  icon: { box: Css; stroke: string };
  /** Título do cartão, número grande e frase por cima do cartão. */
  title: Css;
  figure: Css;
  headline: Css & { fontSize: number };
  headlineInk: string;
  /** Palavra entre *asteriscos* na frase. */
  emphasis: Css;
};

const iconGlow = (color: string): Tone['icon'] => ({ box: { borderRadius: '28%', background: color, boxShadow: `0 10px 26px ${color}55, inset 0 2px 1px rgba(255,255,255,0.4)` }, stroke: isLight(color) ? '#111111' : '#fff' });
const plain = { title: { fontWeight: 700, letterSpacing: '-0.025em' }, figure: { fontWeight: 700, letterSpacing: '-0.05em' } };

export const toneOf = (theme: GlassTheme, t: StyleTokens): Tone => {
  const { primary, accent } = t.colors;
  const brand = { theme, primary, accent };
  const colored = { color: primary };
  switch (theme) {
    case 'claro':
    case 'escuro': {
      const light = theme === 'claro';
      const ink = light ? '#1D1D1F' : '#FFFFFF';
      const line = light ? 'rgba(29,29,31,0.1)' : 'rgba(255,255,255,0.14)';
      const edge = light ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.3)';
      return {
        ...brand,
        ...plain,
        ink,
        line,
        soft: light ? 'rgba(29,29,31,0.6)' : 'rgba(255,255,255,0.66)',
        up: '#34C759',
        down: '#FF453A',
        sheen: edge,
        panel: {
          borderRadius: 52,
          background: light ? 'linear-gradient(160deg, rgba(255,255,255,0.86), rgba(255,255,255,0.66))' : 'linear-gradient(160deg, rgba(54,56,66,0.66), rgba(20,21,28,0.72))',
          backdropFilter: 'blur(34px) saturate(1.6)',
          boxShadow: `${light ? '0 50px 110px -20px rgba(40,44,70,0.32), 0 8px 24px rgba(40,44,70,0.1)' : '0 50px 110px -10px rgba(0,0,0,0.6)'}, inset 0 2px 1px ${edge}, inset 0 0 0 1.5px ${line}`,
        },
        icon: iconGlow(primary),
        headline: { fontSize: 100, fontWeight: 700, letterSpacing: '-0.04em' },
        headlineInk: ink,
        emphasis: colored,
      };
    }
    case 'liquido': {
      // O vidro segue a marca: preset de fundo claro pede vidro claro com letra escura.
      const light = isLight(t.colors.bg);
      const ink = light ? t.colors.text : '#FFFFFF';
      return {
        ...brand,
        ...plain,
        ink,
        soft: light ? t.colors.muted : 'rgba(255,255,255,0.8)',
        line: light ? 'rgba(29,29,31,0.12)' : 'rgba(255,255,255,0.2)',
        up: light ? '#159A4A' : '#3FE07A',
        down: light ? '#D93025' : '#FF6259',
        sheen: null,
        panel: { borderRadius: 76, textShadow: light ? undefined : '0 1px 14px rgba(0,0,0,0.28)' },
        liquid: {
          depth: 50, bend: 135, prism: 0.1, frost: 9, shine: 1,
          ...(light ? { shadow: 0.2, tint: '#FFFFFF', tintAmount: 0.5 } : { shadow: 0.42, tint: '#0B0E18', tintAmount: 0.36 }),
        },
        icon: iconGlow(primary),
        headline: { fontSize: 104, fontWeight: 700, letterSpacing: '-0.04em' },
        headlineInk: ink,
        // As ondas do fundo têm a cor da marca: o destaque se afasta dela para não sumir em cima delas.
        emphasis: { color: light ? `color-mix(in srgb, ${primary} 82%, black)` : `color-mix(in srgb, ${primary} 42%, white)` },
      };
    }
    case 'papel':
      return {
        ...brand,
        ink: '#1E1A16',
        soft: '#6F665B',
        line: 'rgba(30,26,22,0.16)',
        up: '#1F7A4D',
        down: '#B3341F',
        sheen: null,
        panel: { borderRadius: 10, background: '#FFFDF8', boxShadow: '0 2px 0 rgba(30,26,22,0.08), 0 44px 80px -30px rgba(70,50,25,0.45), inset 0 0 0 2px rgba(30,26,22,0.14)' },
        icon: { box: { borderRadius: '50%', background: 'transparent', boxShadow: `inset 0 0 0 4px ${primary}` }, stroke: primary },
        title: { fontFamily: fontFamily('dmserif'), fontWeight: 400, letterSpacing: '-0.01em', fontSize: 52 },
        figure: { fontFamily: fontFamily('dmserif'), fontWeight: 400, letterSpacing: '-0.03em' },
        headline: { fontSize: 118, fontFamily: fontFamily('dmserif'), fontWeight: 400, letterSpacing: '-0.025em' },
        headlineInk: '#1E1A16',
        emphasis: { ...colored, fontFamily: fontFamily('instrument'), fontStyle: 'italic', fontSize: '1.12em' },
      };
    case 'neon':
      return {
        ...brand,
        ink: '#F4F7FF',
        soft: 'rgba(214,222,255,0.72)',
        line: alpha(primary, 0.28),
        up: '#3DFFA2',
        down: '#FF4D6D',
        sheen: null,
        panel: { borderRadius: 18, background: 'rgba(6,7,16,0.86)', boxShadow: `inset 0 0 0 3px ${primary}, inset 0 0 60px ${alpha(primary, 0.22)}, 0 0 26px ${alpha(primary, 0.6)}, 0 0 110px ${alpha(primary, 0.35)}` },
        icon: { box: { borderRadius: 12, background: alpha(primary, 0.16), boxShadow: `inset 0 0 0 3px ${accent}, 0 0 24px ${alpha(accent, 0.5)}` }, stroke: accent },
        title: { fontFamily: fontFamily('grotesk'), fontWeight: 700, letterSpacing: '-0.02em' },
        figure: { fontFamily: fontFamily('mono'), fontWeight: 700, letterSpacing: '-0.07em', fontSize: 108 },
        headline: { fontSize: 92, fontFamily: fontFamily('mono'), fontWeight: 700, letterSpacing: '-0.06em' },
        headlineInk: '#F4F7FF',
        emphasis: { color: accent, textShadow: `0 0 0.35em ${accent}` },
      };
    case 'cartaz':
      return {
        ...brand,
        // A principal pinta o fundo; dentro do cartão branco quem aparece é o destaque.
        primary: accent,
        ink: '#111111',
        soft: '#4A4A4A',
        line: 'rgba(17,17,17,0.16)',
        up: '#00A85A',
        down: '#E5261F',
        sheen: null,
        panel: { borderRadius: 26, background: '#FFFFFF', boxShadow: 'inset 0 0 0 8px #111111, 22px 22px 0 #111111' },
        icon: { box: { borderRadius: 14, background: accent, boxShadow: 'inset 0 0 0 6px #111111' }, stroke: '#111111' },
        title: { fontFamily: fontFamily('archivo'), fontWeight: 400, letterSpacing: '-0.03em' },
        figure: { fontFamily: fontFamily('archivo'), fontWeight: 400, letterSpacing: '-0.06em', fontSize: 116 },
        headline: { fontSize: 148, fontFamily: fontFamily('anton'), fontWeight: 400, letterSpacing: '-0.01em', textTransform: 'uppercase' },
        headlineInk: isLight(primary) ? '#111111' : '#FFFFFF',
        emphasis: { color: '#111111', background: accent, padding: '0 0.14em', boxShadow: 'inset 0 0 0 6px #111111', rotate: '-2deg' },
      };
    case 'argila':
      return {
        ...brand,
        ink: '#2A2347',
        soft: '#6C6488',
        line: alpha(primary, 0.14),
        up: '#2FBF71',
        down: '#F2606B',
        sheen: null,
        panel: { borderRadius: 92, background: '#FFFFFF', boxShadow: `inset -14px -18px 34px ${alpha(primary, 0.2)}, inset 14px 16px 26px #FFFFFF, 0 60px 90px -20px ${alpha(primary, 0.45)}, 0 16px 30px ${alpha(primary, 0.16)}` },
        icon: { box: { borderRadius: '42%', background: primary, boxShadow: `inset -6px -8px 14px rgba(0,0,0,0.22), inset 6px 7px 12px rgba(255,255,255,0.5), 0 14px 24px ${alpha(primary, 0.4)}` }, stroke: '#fff' },
        title: { fontFamily: fontFamily('fredoka'), fontWeight: 700, letterSpacing: '-0.01em' },
        figure: { fontFamily: fontFamily('fredoka'), fontWeight: 700, letterSpacing: '-0.03em' },
        headline: { fontSize: 112, fontFamily: fontFamily('fredoka'), fontWeight: 700, letterSpacing: '-0.02em' },
        headlineInk: '#2A2347',
        emphasis: colored,
      };
  }
};

/** Pontos de luz do vidro: x e y em fração da tela, tamanho em px e quanto acompanham a câmera. */
const LIGHTS = [
  { x: 0.15, y: 0.2, size: 900, follow: 0.1, color: 'primary' },
  { x: 0.9, y: 0.75, size: 1100, follow: 0.16, color: 'accent' },
  { x: 0.55, y: 1.05, size: 800, follow: 0.24, color: 'primary' },
] as const;

const Lights: React.FC<BackdropProps & { opacity: number }> = ({ x, y, opacity }) => {
  const { width, height } = useVideoConfig();
  const { colors } = useTokens();
  return LIGHTS.map((l, i) => (
    <div
      key={i}
      style={{
        position: 'absolute',
        left: l.x * width - l.size / 2 - ((x * l.follow) % (width * 0.5)),
        top: l.y * height - l.size / 2 - ((y * l.follow) % (height * 0.3)),
        width: l.size,
        height: l.size,
        background: `radial-gradient(circle, ${colors[l.color]} 0%, transparent 68%)`,
        opacity,
      }}
    />
  ));
};

/** Bolas de massinha: a luz vem de cima à esquerda, como nas placas. */
const BALLS = [
  { x: 0.1, y: 0.12, size: 330, follow: 0.12, tint: 'primary' },
  { x: 0.92, y: 0.24, size: 210, follow: 0.2, tint: 'accent' },
  { x: 0.05, y: 0.8, size: 250, follow: 0.26, tint: 'accent' },
  { x: 0.86, y: 0.88, size: 420, follow: 0.16, tint: 'primary' },
] as const;

/** Faixas de cor que ondulam: o vidro líquido só aparece quando há contorno atrás dele para entortar. */
const LiquidWaves: React.FC<BackdropProps & { t: number }> = ({ x, y, t }) => {
  const { width, height } = useVideoConfig();
  const { colors } = useTokens();
  const strength = isLight(colors.bg) ? 0.6 : 1;
  const id = `ondas${React.useId().replace(/[^\w-]/g, '')}`;
  const count = 7;
  const space = height / (count - 1.5);
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        {(['primary', 'accent'] as const).map((c, i) => (
          <linearGradient key={c} id={`${id}${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={colors[c]} stopOpacity={0.85 * strength} />
            <stop offset="0.55" stopColor={colors[c]} stopOpacity={0.42 * strength} />
            <stop offset="1" stopColor={colors[c]} stopOpacity={0.12 * strength} />
          </linearGradient>
        ))}
      </defs>
      {Array.from({ length: count }, (_, i) => {
        const at = (px: number) => {
          const u = (px + x * 0.12) / width;
          return (i - 0.3) * space - (y * 0.05) % space + Math.sin(u * 4.2 + i * 1.3 + t * 0.7) * height * 0.055 + Math.sin(u * 9 - i + t * 0.45) * height * 0.018;
        };
        const thick = space * (0.36 + 0.14 * Math.sin(i * 2.1 + t * 0.5));
        const xs = Array.from({ length: 28 }, (_, k) => (k / 27) * width);
        const d = `M${xs.map((px) => `${px.toFixed(1)},${at(px).toFixed(1)}`).join('L')}L${[...xs].reverse().map((px) => `${px.toFixed(1)},${(at(px) + thick).toFixed(1)}`).join('L')}Z`;
        return <path key={i} d={d} fill={`url(#${id}${i % 2})`} />;
      })}
    </svg>
  );
};

type BackdropProps = { /** Quanto a câmera já andou, em px: o fundo acompanha mais devagar. */ x: number; y: number };

/** Mundo atrás dos cartões, no mesmo acabamento deles. */
export const Backdrop: React.FC<BackdropProps & { theme: GlassTheme; background?: string }> = ({ theme, background, x, y }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { colors } = useTokens();
  const t = frame / fps;
  const fill = (color: string, children?: React.ReactNode) => <AbsoluteFill style={{ background: background || color, overflow: 'hidden' }}>{children}</AbsoluteFill>;
  switch (theme) {
    case 'escuro':
    case 'claro':
      return fill(
        theme === 'claro' ? '#EEF0F5' : '#07080D',
        <>
          <Lights x={x} y={y} opacity={theme === 'claro' ? 0.16 : 0.24} />
          {Array.from({ length: 26 }, (_, i) => {
            // Poeira em três distâncias: é ela que mostra a profundidade quando a câmera anda.
            const near = 0.12 + (i % 3) * 0.16;
            const wrap = (v: number, m: number) => ((v % m) + m) % m;
            const size = 3 + (i % 3) * 3;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: wrap(random(`px${i}`) * width - x * near, width),
                  top: wrap(random(`py${i}`) * height - y * near - t * 22 * near * 4, height),
                  width: size,
                  height: size,
                  borderRadius: size,
                  background: theme === 'claro' ? colors.primary : '#fff',
                  opacity: 0.12 + 0.16 * random(`po${i}`),
                }}
              />
            );
          })}
        </>,
      );
    case 'liquido':
      return fill(isLight(colors.bg) ? colors.bg : '#080A14', <LiquidWaves x={x} y={y} t={t} />);
    case 'papel':
      return fill(
        '#F3ECDF',
        <>
          <div style={{ position: 'absolute', left: width * 0.62 - x * 0.12, top: height * 0.1 - y * 0.12, width: 900, height: 900, borderRadius: 900, background: alpha(colors.primary, 0.12) }} />
          <AbsoluteFill style={{ backgroundImage: 'linear-gradient(90deg, rgba(30,26,22,0.09) 2px, transparent 2px)', backgroundSize: `${width / 4}px 100%`, backgroundPosition: `${-x * 0.3}px 0` }} />
          <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(30,26,22,0.09) 2px, transparent 2px)', backgroundSize: `100% ${width / 2}px`, backgroundPosition: `0 ${-y * 0.3}px` }} />
        </>,
      );
    case 'neon': {
      const cell = 135;
      const floor = (top: boolean): Css => ({
        position: 'absolute',
        left: '-100%',
        width: '300%',
        height: '90%',
        [top ? 'top' : 'bottom']: 0,
        backgroundImage: `linear-gradient(${colors.primary} 3px, transparent 3px), linear-gradient(90deg, ${colors.primary} 3px, transparent 3px)`,
        backgroundSize: `${cell}px ${cell}px`,
        backgroundPosition: `${-x * 0.35}px ${(top ? -1 : 1) * (t * 90 + y * 0.35)}px`,
        transform: `perspective(900px) rotateX(${top ? -74 : 74}deg)`,
        transformOrigin: top ? '50% 0%' : '50% 100%',
        opacity: 0.75,
        maskImage: `linear-gradient(${top ? 0 : 180}deg, transparent 10%, #000 90%)`,
      });
      return fill(
        '#04050C',
        <>
          <Lights x={x} y={y} opacity={0.2} />
          <div style={floor(true)} />
          <div style={floor(false)} />
        </>,
      );
    }
    case 'cartaz': {
      const dark = isLight(background || colors.primary) ? 'rgba(17,17,17,0.13)' : 'rgba(255,255,255,0.16)';
      return fill(
        colors.primary,
        <>
          <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${dark} 30%, transparent 32%)`, backgroundSize: '54px 54px', backgroundPosition: `${-x * 0.25}px ${-y * 0.25 - t * 14}px`, maskImage: 'linear-gradient(200deg, #000 0%, transparent 46%, transparent 62%, #000 100%)' }} />
          <div style={{ position: 'absolute', inset: '-20% -60%', background: `linear-gradient(115deg, transparent 47%, ${colors.accent} 47%, ${colors.accent} 53%, transparent 53%)`, transform: `translateX(${-((x * 0.18) % (width * 0.7))}px)`, opacity: 0.9 }} />
        </>,
      );
    }
    case 'argila':
      return fill(
        `linear-gradient(165deg, ${colors.bg}, ${alpha(colors.primary, 0.26)}), #FFFFFF`,
        BALLS.map((b, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: b.x * width - b.size / 2 - ((x * b.follow) % (width * 0.35)),
              top: b.y * height - b.size / 2 - ((y * b.follow) % (height * 0.12)) + Math.sin(t * 1.1 + i * 1.7) * 22,
              width: b.size,
              height: b.size,
              borderRadius: b.size,
              background: `radial-gradient(circle at 34% 28%, #FFFFFF 0%, ${colors[b.tint]} 62%)`,
              boxShadow: `inset -18px -26px 46px ${alpha(colors[b.tint], 0.7)}, 0 50px 70px -20px ${alpha(colors[b.tint], 0.5)}`,
              opacity: 0.62,
            }}
          />
        )),
      );
  }
};

export const sceneMaterialSchema = z.object({
  ...sceneFields,
  theme: z.enum(glassThemes).default('papel').describe(themeHelp),
  background: z.string().default('').describe('Cor do fundo em #RRGGBB (vazio = do acabamento)'),
});

/** O fundo dos cartões, sozinho: para título, fecho ou cartão solto no mesmo mundo da câmera contínua. */
export const SceneMaterial: React.FC<z.infer<typeof sceneMaterialSchema> & BaseMotionProps> = ({ theme, background }) => {
  const frame = useCurrentFrame();
  return <Backdrop theme={theme} background={background} x={frame * 2.2} y={frame * 1.2} />;
};
