import { Easing, interpolate } from 'remotion';
import { clamp01, enter, exit } from '../core/motion';
import type { Css } from './styles';

/**
 * Entradas, saídas e movimento contínuo de texto. Tudo é função do quadro, sem estado:
 * o mesmo quadro dá sempre a mesma imagem, no editor e no MP4.
 */
export type SplitBy = 'letra' | 'palavra' | 'linha' | 'tudo';

type Pose = {
  x?: number;
  y?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  /** Inclinação lateral, em graus. */
  skew?: number;
  blur?: number;
  opacity?: number;
  /** Recorte (clip-path) para entradas e saídas em cortina. */
  clip?: string;
  /** Ponto em torno do qual gira e escala. Sem isso, o centro. */
  origin?: string;
};

type InDef = {
  label: string;
  /** Divisão que melhor combina com a animação (usada quando a pessoa não escolhe). */
  by: SplitBy;
  /** Quadros entre uma unidade e a próxima, a 30 fps. */
  stagger: Record<SplitBy, number>;
  /** A unidade surge de dentro de uma máscara. */
  mask?: boolean;
  /** f = quadro desde a entrada da unidade; i = posição da unidade entre as n do texto. Distâncias em "em". */
  pose: (f: number, fps: number, i: number, n: number) => Pose;
  sfx?: string;
};

const STEP = { letra: 1.1, palavra: 3, linha: 5, tudo: 0 };
const ramp = (f: number, d: number, easing = Easing.out(Easing.cubic)) => interpolate(f, [0, d], [0, 1], { ...clamp01, easing });
const expo = Easing.out(Easing.exp);
/** Sorteio fixo por posição: cada letra ganha um valor diferente, mas o mesmo em todo render. */
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const NOW = { letra: 0, palavra: 0, linha: 4, tudo: 0 };

export const textIn = {
  surgir: {
    label: 'Surgir',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'smooth');
      return { y: (1 - p) * 0.5, opacity: ramp(f, 8) };
    },
    sfx: 'swipe',
  },
  subir: {
    label: 'Subir da máscara',
    by: 'palavra',
    stagger: STEP,
    mask: true,
    pose: (f) => ({ y: (1 - ramp(f, 14, Easing.out(Easing.exp))) * 1.25 }),
    sfx: 'swipe',
  },
  saltar: {
    label: 'Saltar',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'bouncy');
      return { scale: p, opacity: ramp(f, 3) };
    },
    sfx: 'pop',
  },
  carimbo: {
    label: 'Carimbo',
    by: 'tudo',
    stagger: { ...STEP, palavra: 6 },
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'snappy');
      const shakeLeft = f > 4 ? Math.max(0, 1 - (f - 4) / 9) : 0;
      return {
        scale: interpolate(p, [0, 1], [2.3, 1]),
        blur: (1 - ramp(f, 5)) * 0.14,
        opacity: ramp(f, 3),
        x: Math.sin(f * 2.7) * 0.07 * shakeLeft,
        y: Math.cos(f * 3.1) * 0.07 * shakeLeft,
      };
    },
    sfx: 'impact',
  },
  desfoque: {
    label: 'Foco',
    by: 'letra',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 13);
      return { blur: (1 - p) * 0.22, opacity: p, y: (1 - p) * 0.14, scale: 1 + (1 - p) * 0.12 };
    },
    sfx: 'swipe',
  },
  virar: {
    label: 'Virar',
    by: 'letra',
    stagger: STEP,
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'snappy');
      return { rotateX: (1 - p) * -95, y: (1 - p) * 0.35, opacity: ramp(f, 4) };
    },
    sfx: 'whoosh',
  },
  deslizar: {
    label: 'Deslizar',
    by: 'linha',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 14, Easing.out(Easing.exp));
      return { x: (1 - p) * -5, blur: (1 - p) * 0.14, opacity: ramp(f, 5) };
    },
    sfx: 'whoosh',
  },
  digitar: {
    label: 'Digitar',
    by: 'letra',
    stagger: { letra: 1.7, palavra: 6, linha: 14, tudo: 0 },
    pose: (f) => ({ opacity: f >= 0 ? 1 : 0 }),
    sfx: 'typing',
  },
  cair: {
    label: 'Cair de cima',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => ({ y: (enter(f, fps, 0, 'bouncy') - 1) * 2.2, opacity: ramp(f, 3) }),
    sfx: 'thud',
  },
  aproximar: {
    label: 'Aproximar',
    by: 'tudo',
    stagger: STEP,
    pose: (f, fps) => ({ scale: 0.55 + 0.45 * enter(f, fps, 0, 'smooth'), blur: (1 - ramp(f, 10)) * 0.1, opacity: ramp(f, 8) }),
    sfx: 'whoosh',
  },
  recuar: {
    label: 'Recuar',
    by: 'palavra',
    stagger: STEP,
    pose: (f) => ({ scale: 1 + (1 - ramp(f, 12, expo)) * 0.9, opacity: ramp(f, 5) }),
    sfx: 'swipe',
  },
  girar: {
    label: 'Girar',
    by: 'letra',
    stagger: STEP,
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'snappy');
      return { rotate: (1 - p) * -140, scale: p, opacity: ramp(f, 3) };
    },
    sfx: 'whoosh-giro',
  },
  porta: {
    label: 'Porta',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => ({ rotateY: (1 - enter(f, fps, 0, 'snappy')) * 90, opacity: ramp(f, 4) }),
    sfx: 'whoosh',
  },
  elastico: {
    label: 'Elástico',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => {
      const p = enter(f, fps, 0, 'bouncy');
      return { scaleX: 2 - p, scaleY: p, opacity: ramp(f, 3) };
    },
    sfx: 'pop',
  },
  onda: {
    label: 'Onda',
    by: 'letra',
    stagger: { ...STEP, letra: 1.6 },
    // Sobe, passa da linha e pousa: em sequência, as letras desenham uma onda.
    pose: (f) => ({ y: (1 - ramp(f, 6)) * 0.6 - Math.sin(Math.min(f / 14, 1) * Math.PI) * 0.4, opacity: ramp(f, 4) }),
    sfx: 'swipe',
  },
  direita: {
    label: 'Deslizar da direita',
    by: 'linha',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 14, expo);
      return { x: (1 - p) * 5, blur: (1 - p) * 0.14, opacity: ramp(f, 5) };
    },
    sfx: 'whoosh',
  },
  baixo: {
    label: 'Subir de baixo',
    by: 'tudo',
    stagger: STEP,
    pose: (f) => ({ y: (1 - ramp(f, 18, expo)) * 4, opacity: ramp(f, 6) }),
    sfx: 'whoosh-grave',
  },
  rasante: {
    label: 'Rasante',
    by: 'palavra',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 12, expo);
      return { x: (1 - p) * -2.2, skew: (1 - p) * -28, blur: (1 - p) * 0.08, opacity: ramp(f, 4) };
    },
    sfx: 'swipe',
  },
  piscar: {
    label: 'Acender (neon)',
    by: 'tudo',
    stagger: STEP,
    pose: (f) => ({ opacity: f >= 11 ? 1 : [0.9, 0.9, 0.1, 0.1, 1, 1, 0.2, 0.2, 0.85, 0.85, 0.3][Math.floor(f)] }),
    sfx: 'shimmer',
  },
  juntar: {
    label: 'Juntar letras',
    by: 'letra',
    stagger: { ...STEP, letra: 0.6 },
    pose: (f, _fps, i) => {
      const p = ramp(f, 18, expo);
      return { x: (1 - p) * (rnd(i, 1) - 0.5) * 6, y: (1 - p) * (rnd(i, 2) - 0.5) * 6, rotate: (1 - p) * (rnd(i, 3) - 0.5) * 240, opacity: ramp(f, 6) };
    },
    sfx: 'riser-curto',
  },
  zigzag: {
    label: 'Zigue-zague',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps, i) => ({ y: (1 - enter(f, fps, 0, 'smooth')) * (i % 2 ? 1.1 : -1.1), opacity: ramp(f, 5) }),
    sfx: 'swipe',
  },
  espacar: {
    label: 'Fechar espaçamento',
    by: 'letra',
    stagger: NOW,
    // Todas as letras partem afastadas do centro e se juntam ao mesmo tempo.
    pose: (f, _fps, i, n) => {
      const p = ramp(f, 20, expo);
      return { x: (1 - p) * (i - (n - 1) / 2) * 0.35, blur: (1 - p) * 0.06, opacity: ramp(f, 8) };
    },
    sfx: 'riser-curto',
  },
  revelar: {
    label: 'Revelar (cortina)',
    by: 'linha',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 14, Easing.inOut(Easing.cubic));
      return p < 1 ? { clip: `inset(-0.4em ${(1 - p) * 100}% -0.4em -0.4em)` } : {};
    },
    sfx: 'swipe',
  },
  centro: {
    label: 'Abrir do centro',
    by: 'linha',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 14, Easing.inOut(Easing.cubic));
      return p < 1 ? { clip: `inset(-0.4em ${(1 - p) * 50}% -0.4em ${(1 - p) * 50}%)` } : {};
    },
    sfx: 'shutter',
  },
  descer: {
    label: 'Descer da máscara',
    by: 'palavra',
    stagger: STEP,
    // Espelho de "subir": o recorte de cima acompanha a descida, então a máscara parece parada.
    pose: (f) => {
      const d = (1 - ramp(f, 14, expo)) * 1.25;
      return d > 0.001 ? { y: -d, clip: `inset(${d - 0.14}em -1em -1em -1em)` } : {};
    },
    sfx: 'swipe',
  },
  glitch: {
    label: 'Glitch',
    by: 'tudo',
    stagger: STEP,
    pose: (f) => {
      const k = Math.floor(f);
      return k < 9 ? { x: (rnd(k, 1) - 0.5) * 0.5, skew: (rnd(k, 2) - 0.5) * 30, opacity: rnd(k, 3) > 0.3 ? 1 : 0.2 } : {};
    },
    sfx: 'glitch',
  },
  pipocar: {
    label: 'Pipocar',
    by: 'letra',
    stagger: STEP,
    pose: (f, fps, i) => {
      const p = enter(f, fps, 0, 'bouncy');
      return { scale: p, rotate: (1 - p) * (rnd(i, 4) - 0.5) * 90, y: (1 - p) * 0.4, opacity: ramp(f, 2) };
    },
    sfx: 'pop',
  },
  rolar: {
    label: 'Rolar',
    by: 'palavra',
    stagger: STEP,
    pose: (f) => {
      const p = ramp(f, 16, expo);
      return { x: (1 - p) * -3, rotate: (1 - p) * -200, opacity: ramp(f, 4) };
    },
    sfx: 'whoosh-giro',
  },
  crescer: {
    label: 'Crescer do chão',
    by: 'palavra',
    stagger: STEP,
    pose: (f, fps) => ({ scaleY: enter(f, fps, 0, 'bouncy'), origin: '50% 100%', opacity: ramp(f, 2) }),
    sfx: 'pop',
  },
  pendurar: {
    label: 'Pendurar',
    by: 'palavra',
    stagger: STEP,
    // Cai preso pelo topo e balança até parar.
    pose: (f) => ({ y: (1 - ramp(f, 6)) * -0.5, rotate: Math.sin(f * 0.5) * 25 * Math.max(0, 1 - f / 22), origin: '50% 0%', opacity: ramp(f, 3) }),
    sfx: 'swipe',
  },
  nenhuma: { label: 'Sem entrada', by: 'tudo', stagger: STEP, pose: () => ({}) },
} satisfies Record<string, InDef>;

export const textOut = {
  sumir: { label: 'Sumir', frames: 7, pose: (p: number): Pose => ({ opacity: 1 - p, y: -p * 0.2 }) },
  encolher: { label: 'Encolher', frames: 7, pose: (p: number): Pose => ({ opacity: 1 - p, scale: 1 - p * 0.45 }) },
  desfocar: { label: 'Desfocar', frames: 9, pose: (p: number): Pose => ({ opacity: 1 - p, blur: p * 0.25, scale: 1 + p * 0.1 }) },
  cair: { label: 'Cair', frames: 10, pose: (p: number): Pose => ({ opacity: 1 - p * p, y: p * 1.8, rotate: p * 5 }) },
  subir: { label: 'Subir', frames: 9, pose: (p: number): Pose => ({ opacity: 1 - p, y: -p * 2.2 }) },
  esquerda: { label: 'Sair pela esquerda', frames: 9, pose: (p: number): Pose => ({ opacity: 1 - p * p, x: -p * 6, blur: p * 0.12 }) },
  direita: { label: 'Sair pela direita', frames: 9, pose: (p: number): Pose => ({ opacity: 1 - p * p, x: p * 6, blur: p * 0.12 }) },
  girar: { label: 'Girar e sumir', frames: 10, pose: (p: number): Pose => ({ opacity: 1 - p, rotate: p * 120, scale: 1 - p }) },
  estourar: { label: 'Estourar', frames: 8, pose: (p: number): Pose => ({ opacity: 1 - p, scale: 1 + p * 1.4, blur: p * 0.2 }) },
  tombar: { label: 'Tombar', frames: 9, pose: (p: number): Pose => ({ opacity: 1 - p, rotateX: p * 85, y: p * 0.3 }) },
  // Só recorta durante a saída: antes disso o recorte comeria sombra e brilho do texto parado.
  apagar: { label: 'Apagar (cortina)', frames: 10, pose: (p: number): Pose => (p > 0 ? { clip: `inset(-0.5em ${p * 100}% -0.5em -0.5em)` } : {}) },
  piscar: { label: 'Piscar e sumir', frames: 10, pose: (p: number): Pose => (p > 0 ? { opacity: (Math.floor(p * 10) % 2 ? 0.15 : 1) * (1 - p * 0.4) } : {}) },
  achatar: { label: 'Achatar', frames: 7, pose: (p: number): Pose => ({ opacity: 1 - p * p, scaleX: 1 + p * 0.4, scaleY: 1 - p }) },
  glitch: {
    label: 'Glitch',
    frames: 8,
    pose: (p: number): Pose => {
      const k = Math.floor(p * 8);
      return p > 0 ? { opacity: 1 - p, x: (rnd(k, 1) - 0.5) * 0.6, skew: (rnd(k, 2) - 0.5) * 40 } : {};
    },
  },
  voar: { label: 'Voar', frames: 10, pose: (p: number): Pose => ({ opacity: 1 - p, x: p * 2, y: -p * 1.5, rotate: p * 18 }) },
  nenhuma: { label: 'Corte seco', frames: 1, pose: (): Pose => ({}) },
};

export const textLoop = {
  nenhum: { label: 'Parado', pose: (): Pose => ({}) },
  flutuar: { label: 'Flutuar', pose: (s: number): Pose => ({ y: Math.sin(s * 2.6) * 0.07 }) },
  pulsar: { label: 'Pulsar', pose: (s: number): Pose => ({ scale: 1 + Math.pow(Math.max(0, Math.sin(s * Math.PI * 2)), 3) * 0.06 }) },
  balancar: { label: 'Balançar', pose: (s: number): Pose => ({ rotate: Math.sin(s * 3.4) * 1.8 }) },
  aproximar: { label: 'Aproximar devagar', pose: (s: number): Pose => ({ scale: 1 + s * 0.025 }) },
  afastar: { label: 'Afastar devagar', pose: (s: number): Pose => ({ scale: Math.max(0.85, 1 - s * 0.02) }) },
  tremer: { label: 'Tremer', pose: (s: number): Pose => ({ x: Math.sin(s * 61) * 0.012, y: Math.cos(s * 53) * 0.012, rotate: Math.sin(s * 47) * 0.4 }) },
  respirar: { label: 'Respirar', pose: (s: number): Pose => ({ scale: 1 + Math.sin(s * 1.6) * 0.025 }) },
  quicar: { label: 'Quicar', pose: (s: number): Pose => ({ y: -Math.abs(Math.sin(s * 4.2)) * 0.12 }) },
  deriva: { label: 'Deslizar devagar', pose: (s: number): Pose => ({ x: Math.sin(s * 0.9) * 0.18 }) },
  orbitar: { label: 'Orbitar', pose: (s: number): Pose => ({ x: Math.cos(s * 2) * 0.05, y: Math.sin(s * 2) * 0.05 }) },
  gelatina: { label: 'Gelatina', pose: (s: number): Pose => ({ scaleX: 1 + Math.sin(s * 7) * 0.03, scaleY: 1 - Math.sin(s * 7) * 0.03 }) },
  pendulo: { label: 'Pêndulo', pose: (s: number): Pose => ({ rotate: Math.sin(s * 2.2) * 4, origin: '50% 0%' }) },
  batida: {
    label: 'Batida (coração)',
    // Duas pulsadas seguidas e uma pausa, 72 vezes por minuto.
    pose: (s: number): Pose => {
      const t = (s * 1.2) % 1;
      const beat = (c: number) => Math.exp(-((t - c) ** 2) / 0.004);
      return { scale: 1 + (beat(0.08) + beat(0.3) * 0.6) * 0.07 };
    },
  },
  eixo: { label: 'Girar no eixo', pose: (s: number): Pose => ({ rotateY: Math.sin(s * 1.8) * 18 }) },
  falhar: { label: 'Neon falhando', pose: (s: number): Pose => ({ opacity: rnd(Math.floor(s * 14), 5) > 0.12 ? 1 : 0.45 }) },
};

export type TextInId = keyof typeof textIn;
/** Som que combina com a entrada, para os sons automáticos. */
export const textInSfx = (id: string = 'surgir'): string | undefined => (textIn as Record<string, InDef>)[id]?.sfx;
export type TextOutId = keyof typeof textOut;
export type TextLoopId = keyof typeof textLoop;
const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const textInIds = keys(textIn);
export const textOutIds = keys(textOut);
export const textLoopIds = keys(textLoop);

/** Pose → CSS. Em repouso não devolve transform nem filter, para a letra não perder nitidez. */
export const poseCss = (p: Pose): Css => {
  const t: string[] = [];
  if (p.x || p.y) t.push(`translate(${p.x ?? 0}em, ${p.y ?? 0}em)`);
  if (p.rotateX || p.rotateY) t.push(`perspective(8em)${p.rotateX ? ` rotateX(${p.rotateX}deg)` : ''}${p.rotateY ? ` rotateY(${p.rotateY}deg)` : ''}`);
  if (p.rotate) t.push(`rotate(${p.rotate}deg)`);
  if (p.skew) t.push(`skewX(${p.skew}deg)`);
  if (p.scaleX !== undefined || p.scaleY !== undefined) t.push(`scale(${(p.scale ?? 1) * (p.scaleX ?? 1)}, ${(p.scale ?? 1) * (p.scaleY ?? 1)})`);
  else if (p.scale !== undefined && p.scale !== 1) t.push(`scale(${p.scale})`);
  return {
    transform: t.length ? t.join(' ') : undefined,
    filter: p.blur && p.blur > 0.001 ? `blur(${p.blur}em)` : undefined,
    opacity: p.opacity,
    // Só entram quando a pose pede: uma chave vazia apagaria o valor de quem compõe este estilo.
    ...(p.clip ? { clipPath: p.clip } : {}),
    ...(p.origin ? { transformOrigin: p.origin } : {}),
  };
};

/** A máscara fica parada enquanto a letra sobe: o recorte acompanha o deslocamento ao contrário. */
const maskBottom = (f: number) => {
  const y = (textIn.subir.pose(f) as Pose).y ?? 0;
  return y > 0.001 ? y - 0.14 : -1;
};

/** Estilo da unidade `index` de `count` no quadro atual. */
export const unitIn = (id: TextInId, by: SplitBy, index: number, count: number, frame: number, fps: number, speed: number, maxFrames: number): Css => {
  const def: InDef = textIn[id];
  const k = fps / 30;
  // Texto longo: aperta o intervalo para a entrada inteira caber no tempo do elemento.
  const step = Math.min((def.stagger[by] * k) / speed, count > 1 ? maxFrames / (count - 1) : Infinity);
  const f = frame - index * step;
  if (f < 0) return { opacity: 0 };
  const css = poseCss(def.pose((f / k) * speed, 30, index, count));
  // Corta só por baixo, e solta o corte no fim para não decepar a sombra.
  return def.mask ? { ...css, clipPath: `inset(-1em -1em ${maskBottom((f / k) * speed)}em -1em)` } : css;
};

export const blockCss = (out: TextOutId, loop: TextLoopId, frame: number, fps: number, duration: number): { out: Css; loop: Css } => {
  const o = textOut[out];
  return {
    out: poseCss(o.pose(exit(frame, duration, Math.round((o.frames * fps) / 30)))),
    loop: poseCss(textLoop[loop].pose(frame / fps)),
  };
};
