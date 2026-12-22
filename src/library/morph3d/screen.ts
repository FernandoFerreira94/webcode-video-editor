import type { StyleTokens } from '../core/tokens';
import type { DeviceId, Rig } from './devices';
import { clamp, hump, lerp, smooth, springTo } from './timeline';

/**
 * A tela viva. Cada aparelho diz onde fica cada bloco; durante o morph os blocos caminham de um arranjo para o outro
 * e o texto nunca é esticado: muda de tamanho e de lugar, como um aplicativo que se reorganiza.
 * Medidas na mesma unidade do objeto 3D, com origem no canto de cima da tela.
 */
export type ScreenData = {
  title: string;
  value: string;
  valueLabel: string;
  metrics: { label: string; value: string }[];
  rows: { name: string; value: string }[];
  nav: string[];
};

type Box = { x: number; y: number; w: number; h: number; r: number; a: number; f: number };
const box = (x: number, y: number, w: number, h: number, r = 0, a = 1, f = 0.06): Box => ({ x, y, w, h, r, a, f });

const NAV = 5;
const METRICS = 3;
export const ROWS = 4;
type Slot =
  | 'nav' | 'brand' | 'title' | 'avatar' | 'hero' | 'heroLabel' | 'heroValue' | 'chart' | 'list' | 'listHead' | 'clock'
  | `nav${number}` | `metric${number}` | `row${number}`;
type Layout = Record<Slot, Box> & { navLabels: Box; status: Box; delta: Box };

const each = (n: number, name: string, make: (i: number) => Box) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}${i}`, make(i)]));

const handheld = (w: number, h: number): Layout => {
  const m = 0.1;
  const inner = w - m * 2;
  const navW = inner * 0.94;
  const col = (inner - 0.12) / METRICS;
  return {
    clock: box(m + 0.04, 0.085, 0.4, 0.1, 0, 1, 0.075),
    brand: box(m, 0.33, 0.01, 0.01, 0.05, 0, 0.09),
    title: box(m + 0.02, 0.31, inner * 0.7, 0.16, 0, 1, 0.13),
    avatar: box(w - m - 0.18, 0.3, 0.18, 0.18, 0.09),
    hero: box(m, 0.58, inner, 1.02, 0.12),
    heroLabel: box(m + 0.1, 0.68, 0.8, 0.08, 0, 1, 0.072),
    heroValue: box(m + 0.1, 0.81, inner - 0.2, 0.2, 0, 1, 0.21),
    delta: box(w - m - 0.42, 0.665, 0.32, 0.105, 0.052, 1, 0.062),
    chart: box(m, 1.06, inner, 0.54, 0.12),
    ...each(METRICS, 'metric', (i) => box(m + i * (col + 0.06), 1.67, col, 0.42, 0.09, 1, 0.056)),
    list: box(m, 2.16, inner, h - 2.16 - 0.44, 0.12),
    listHead: box(m + 0.08, 2.17, inner - 0.16, 0.04, 0, 0, 0.05),
    ...each(ROWS, 'row', (i) => box(m + 0.08, 2.19 + i * 0.205, inner - 0.16, 0.2, 0.06, i < 3 ? 1 : 0, 0.07)),
    status: box(0, 0, 0, 0, 0, 0),
    nav: box((w - navW) / 2, h - 0.37, navW, 0.29, 0.145),
    ...each(NAV, 'nav', (i) => box((w - navW) / 2 + 0.04 + (i * (navW - 0.08)) / NAV, h - 0.335, (navW - 0.08) / NAV, 0.22, 0.11, 1, 0.055)),
    navLabels: box(0, 0, 0, 0, 0, 0),
  } as Layout;
};

const desktop = (w: number, h: number): Layout => {
  const side = 0.62;
  const m = 0.09;
  const x = side + m;
  const inner = w - x - m;
  const top = 0.27;
  const metricH = 0.35;
  const heroW = inner * 0.48;
  const heroH = h - top - m - metricH - 0.07;
  const col = (heroW - 0.12) / METRICS;
  const listX = x + heroW + 0.07;
  const listW = inner - heroW - 0.07;
  const rowH = (h - top - m - 0.21) / ROWS;
  return {
    clock: box(w - m - 0.44, 0.095, 0.3, 0.08, 0, 1, 0.055),
    brand: box(0.08, 0.09, 0.1, 0.1, 0.03, 1, 0.07),
    title: box(x, 0.075, inner * 0.6, 0.12, 0, 1, 0.095),
    avatar: box(w - m - 0.13, 0.07, 0.13, 0.13, 0.065),
    hero: box(x, top, heroW, heroH, 0.07),
    heroLabel: box(x + 0.08, top + 0.065, 0.6, 0.07, 0, 1, 0.055),
    heroValue: box(x + 0.08, top + 0.165, heroW - 0.16, 0.15, 0, 1, 0.155),
    delta: box(x + heroW - 0.31, top + 0.06, 0.24, 0.085, 0.042, 1, 0.05),
    chart: box(x, top + 0.38, heroW, heroH - 0.38, 0.07),
    // A ordem é a do celular (gráfico, números, lista): ao abrir a tela, os blocos se afastam sem se atropelar.
    ...each(METRICS, 'metric', (i) => box(x + i * (col + 0.06), h - m - metricH, col, metricH, 0.06, 1, 0.048)),
    list: box(listX, top, listW, h - top - m, 0.07),
    listHead: box(listX + 0.06, top + 0.05, listW - 0.12, 0.11, 0, 1, 0.046),
    ...each(ROWS, 'row', (i) => box(listX + 0.06, top + 0.17 + i * rowH, listW - 0.12, rowH, 0.04, 1, 0.056)),
    status: box(0, 0, 0, 0, 0, 1),
    nav: box(0, 0, side, h, 0),
    ...each(NAV, 'nav', (i) => box(0.05, 0.31 + i * 0.185, side - 0.1, 0.16, 0.05, 1, 0.056)),
    navLabels: box(0, 0, 0, 0, 0, 1),
  } as Layout;
};

const tablet = (w: number, h: number): Layout => {
  const m = 0.12;
  const inner = w - m * 2;
  const col = (inner - 0.16) / METRICS;
  const base = handheld(w, h);
  const rowH = (h - 1.89 - 0.44 - 0.16) / ROWS;
  return {
    ...base,
    clock: box(m, 0.07, 0.4, 0.08, 0, 1, 0.065),
    brand: box(m, 0.24, 0.13, 0.13, 0.04, 1, 0.07),
    title: box(m + 0.19, 0.235, inner * 0.7, 0.14, 0, 1, 0.125),
    avatar: box(w - m - 0.17, 0.22, 0.17, 0.17, 0.085),
    hero: box(m, 0.46, inner, 0.88, 0.1),
    heroLabel: box(m + 0.1, 0.55, 0.8, 0.08, 0, 1, 0.07),
    heroValue: box(m + 0.1, 0.65, inner - 0.2, 0.2, 0, 1, 0.2),
    delta: box(w - m - 0.42, 0.54, 0.32, 0.1, 0.05, 1, 0.06),
    chart: box(m, 0.9, inner, 0.44, 0.1),
    ...each(METRICS, 'metric', (i) => box(m + i * (col + 0.08), 1.41, col, 0.41, 0.09, 1, 0.066)),
    list: box(m, 1.89, inner, h - 1.89 - 0.42, 0.1),
    listHead: box(m + 0.09, 1.92, inner - 0.18, 0.12, 0, 1, 0.052),
    ...each(ROWS, 'row', (i) => box(m + 0.09, 2.04 + i * rowH, inner - 0.18, rowH, 0.05, 1, 0.068)),
    status: box(0, 0, 0, 0, 0, 1),
  } as Layout;
};

const watch = (w: number, h: number): Layout => {
  const m = 0.13;
  const inner = w - m * 2;
  return {
    clock: box(w - m - 0.42, 0.12, 0.36, 0.12, 0, 1, 0.125),
    brand: box(m + 0.06, 0.12, 0.13, 0.13, 0.045, 1, 0.08),
    title: box(m, 0.12, 0.1, 0.1, 0, 0, 0.08),
    avatar: box(m, 0.12, 0.05, 0.05, 0.025, 0),
    hero: box(0, 0, w, h, 0.33, 0),
    heroLabel: box(m, 0.38, inner, 0.09, 0, 1, 0.09),
    heroValue: box(m, 0.5, inner, 0.24, 0, 1, 0.25),
    delta: box(m, 0.8, 0.4, 0.13, 0.065, 1, 0.082),
    chart: box(0, 0.95, w, h - 0.95, 0),
    ...each(METRICS, 'metric', (i) => box(m + (i * inner) / 3, 1.2, 0.2, 0.1, 0.05, 0, 0.04)),
    list: box(m, h - 0.2, inner, 0.1, 0.05, 0),
    listHead: box(m, h - 0.2, inner, 0.05, 0, 0, 0.04),
    ...each(ROWS, 'row', (i) => box(m, h - 0.2 + i * 0.01, inner, 0.08, 0.04, 0, 0.04)),
    status: box(0, 0, 0, 0, 0, 0),
    nav: box(w / 2 - 0.2, h - 0.1, 0.4, 0.06, 0.03, 0),
    ...each(NAV, 'nav', (i) => box(w / 2 - 0.2 + i * 0.08, h - 0.1, 0.06, 0.06, 0.03, 0, 0.04)),
    navLabels: box(0, 0, 0, 0, 0, 0),
  } as Layout;
};

const LAYOUTS: Record<DeviceId, (w: number, h: number) => Layout> = { celular: handheld, tablet, notebook: desktop, monitor: desktop, relogio: watch };

export const screenSize = (r: Rig) => ({ w: Math.max(0.2, r.panelW - 2 * r.bezelSide), h: Math.max(0.2, r.panelH - r.bezelTop - r.bezelBottom) });

/** Atraso de cada bloco no morph, em fração: o que está em cima lidera e a lista fecha a fila. */
const DELAY: Partial<Record<string, number>> = {
  brand: 0.12, title: 0.04, avatar: 0.08, clock: 0.06, metric0: 0.04, metric1: 0.05, metric2: 0.06, status: 0.14, navLabels: 0.14,
};
/** Quem mora dentro de um bloco anda junto com ele (0,02 a 0,04): atraso diferente faria o texto sair do cartão. */
const delayOf = (key: string) => DELAY[key] ?? (key.startsWith('list') || key.startsWith('row') ? 0.04 : 0.02);

/** Arranjo no meio do caminho. Lugar e tamanho andam como fração da tela, para acompanhar a proporção que muda. */
const layoutAt = (from: { id: DeviceId; rig: Rig }, to: { id: DeviceId; rig: Rig }, size: { w: number; h: number }, p: number): Layout => {
  const [sa, sb] = [screenSize(from.rig), screenSize(to.rig)];
  const [a, b] = [LAYOUTS[from.id](sa.w, sa.h), LAYOUTS[to.id](sb.w, sb.h)];
  // Primeiro encolhe no eixo que aperta, depois cresce no que sobra: assim um bloco abre espaço antes de o outro chegar.
  const widening = sb.w / sb.h >= sa.w / sa.h;
  const out = {} as Layout;
  for (const key of Object.keys(a) as (keyof Layout)[]) {
    const [i, j] = [a[key], b[key]];
    const [appears, leaves] = [j.a > i.a, j.a < i.a];
    const d = leaves ? 0 : delayOf(key);
    const early = springTo(p, 0.06 + d, 0.6 + d);
    const late = springTo(p, 0.2 + d, 0.8 + d);
    // Os ícones do menu vão em diagonal: um eixo antes do outro empilharia todos no mesmo ponto.
    const even = springTo(p, 0.1 + d, 0.74 + d);
    const [qx, qy] = /^nav\d/.test(key) ? [even, even] : widening ? [early, late] : [late, early];
    const c = clamp((early + late) / 2);
    const x = lerp(i.x / sa.w, j.x / sb.w, qx) * size.w;
    const y = lerp(i.y / sa.h, j.y / sb.h, qy) * size.h;
    out[key] = {
      x,
      y,
      w: Math.max(0.001, lerp(i.w / sa.w, j.w / sb.w, qx) * size.w),
      h: Math.max(0.001, lerp(i.h / sa.h, j.h / sb.h, qy) * size.h),
      r: Math.max(0, lerp(i.r, j.r, c)),
      // O que nasce espera ter lugar; o que some sai logo.
      a: appears ? smooth((p - 0.46 - d) / 0.3) : leaves ? 1 - smooth(springTo(p, 0.04, 0.5) / 0.6) : i.a * j.a,
      f: lerp(i.f, j.f, c),
    };
  }
  return out;
};

const mixHex = (a: string, b: string, p: number) => {
  const read = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [read(a), read(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], p))).join(',')})`;
};
/** Letra branca ou escura, a que se lê sobre a cor. */
const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 165 ? '#111111' : '#ffffff';
};
const alpha = (hex: string, a: number) => `${hex}${Math.round(clamp(a) * 255).toString(16).padStart(2, '0')}`;

/** "R$ 12.480" contando: mexe só no número e mantém o que vem antes e depois. */
export const countText = (text: string, p: number) =>
  text.replace(/\d[\d.]*(?:,\d+)?/, (found) => {
    const decimals = found.split(',')[1]?.length ?? 0;
    const n = Number(found.replace(/\./g, '').replace(',', '.'));
    return (n * p).toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: found.includes('.') || n >= 10000 });
  });

/** Curva do gráfico: soma de ondas que sobe com o tempo. Não repete à vista e não usa sorteio. */
const series = (x: number) => 0.5 + 0.17 * Math.sin(x * 1.1) + 0.1 * Math.sin(x * 2.3 + 1.2) + 0.06 * Math.sin(x * 4.1 + 0.4);

const ICONS: ((c: CanvasRenderingContext2D) => void)[] = [
  (c) => { c.moveTo(-0.42, 0.02); c.lineTo(0, -0.4); c.lineTo(0.42, 0.02); c.moveTo(-0.28, -0.08); c.lineTo(-0.28, 0.4); c.lineTo(0.28, 0.4); c.lineTo(0.28, -0.08); },
  (c) => { c.roundRect(-0.38, -0.32, 0.76, 0.72, 0.12); c.moveTo(-0.38, -0.08); c.lineTo(0.38, -0.08); c.moveTo(-0.16, -0.45); c.lineTo(-0.16, -0.24); c.moveTo(0.16, -0.45); c.lineTo(0.16, -0.24); },
  (c) => { c.moveTo(-0.34, 0.36); c.lineTo(-0.34, 0); c.moveTo(0, 0.36); c.lineTo(0, -0.38); c.moveTo(0.34, 0.36); c.lineTo(0.34, -0.14); },
  (c) => { c.arc(0, -0.18, 0.2, 0, Math.PI * 2); c.moveTo(-0.38, 0.4); c.quadraticCurveTo(-0.34, 0.1, 0, 0.1); c.quadraticCurveTo(0.34, 0.1, 0.38, 0.4); },
  (c) => { c.arc(0, 0, 0.17, 0, Math.PI * 2); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.moveTo(Math.cos(a) * 0.31, Math.sin(a) * 0.31); c.lineTo(Math.cos(a) * 0.43, Math.sin(a) * 0.43); } },
];

export type ScreenScene = {
  from: { id: DeviceId; rig: Rig; image?: CanvasImageSource & { width: number; height: number } };
  to: { id: DeviceId; rig: Rig; image?: CanvasImageSource & { width: number; height: number } };
  /** Aparelho agora, no meio do morph. */
  rig: Rig;
  p: number;
  /** Segundos desde a entrada do elemento. */
  t: number;
  data: ScreenData;
  tokens: StyleTokens;
  quality: keyof typeof AREA;
};

/** Pixels da textura, somados. No arquivo final, nitidez em 1080x1920; na prévia, que é menor, desenhar menos é o que mais acelera. */
const AREA = { final: 1_700_000, preview: 600_000 };

export const drawScreen = (canvas: HTMLCanvasElement, scene: ScreenScene) => {
  const { from, to, rig, p, t, data, tokens } = scene;
  const size = screenSize(rig);
  const k = Math.sqrt(AREA[scene.quality] / (size.w * size.h));
  canvas.width = Math.round(size.w * k);
  canvas.height = Math.round(size.h * k);
  const c = canvas.getContext('2d', { willReadFrequently: scene.quality === 'preview' })!;
  const { bg, surface, primary, accent, text, muted } = tokens.colors;
  const light = parseInt(bg.slice(1, 3), 16) > 128;
  const card = light ? surface : mixHex(surface, '#ffffff', 0.05);
  const line = alpha(text, light ? 0.09 : 0.1);
  const family = tokens.fonts.body;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.fillStyle = light ? bg : mixHex(bg, surface, 0.35);
  c.fillRect(0, 0, size.w, size.h);
  const L = layoutAt(from, to, size, p);
  // De fileira para coluna os ícones cruzariam o conteúdo: recolhem e voltam já no lugar; a marca do item ativo faz a ponte.
  const icons = from.id === to.id ? 1 : 1 - hump(p, 0.08, 0.26, 0.62);

  const fade = (a: number, draw: () => void) => {
    if (a <= 0.004) return;
    c.save();
    c.globalAlpha *= a;
    draw();
    c.restore();
  };
  const fill = (b: Box, color: string | CanvasGradient) => {
    c.beginPath();
    c.roundRect(b.x, b.y, b.w, b.h, Math.min(b.r, b.w / 2, b.h / 2));
    c.fillStyle = color;
    c.fill();
  };
  /** Texto alinhado pelo meio da linha; encolhe só o necessário para caber em `max`. */
  const write = (value: string, x: number, y: number, f: number, color: string, weight = 700, align: CanvasTextAlign = 'left', max = 99) => {
    c.font = `${weight} 100px ${family}`;
    const fit = Math.min(1, max / ((c.measureText(value).width * f) / 100));
    c.save();
    c.translate(x, y);
    c.scale((f * fit) / 100, (f * fit) / 100);
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(value, 0, 4);
    c.restore();
  };

  // Barra de baixo do celular, menu lateral do computador: o mesmo bloco.
  const navigation = () => {
    fade(L.nav.a, () => fill(L.nav, light ? surface : mixHex(surface, '#ffffff', 0.09)));
    const tour = t * 0.42;
    const active = Math.floor(tour) % NAV;
    const slide = springTo(tour % 1, 0, 0.35);
    const [now, before] = [L[`nav${active}`], L[`nav${(active + NAV - 1) % NAV}`]];
    const q = tour < 1 ? 1 : slide;
    const pill: Box = { ...now, x: lerp(before.x, now.x, q), y: lerp(before.y, now.y, q) };
    fade(now.a, () => fill(pill, primary));
    for (let i = 0; i < NAV; i++) {
      const b = L[`nav${i}`];
      fade(b.a * (i === active ? 1 : icons), () => {
        const on = i === active ? clamp(q) : 0;
        const s = 0.105;
        const labels = L.navLabels.a;
        c.save();
        c.translate(lerp(b.x + b.w / 2, b.x + 0.1, labels), b.y + b.h / 2);
        c.scale(s, s);
        c.beginPath();
        ICONS[i](c);
        c.lineWidth = 0.13;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = on > 0.5 ? inkOn(primary) : muted;
        c.stroke();
        c.restore();
        fade(labels, () => write(data.nav[i] ?? '', b.x + 0.19, b.y + b.h / 2, b.f, on > 0.5 ? inkOn(primary) : text, 500, 'left', b.w - 0.22));
      });
    }
    fade(L.brand.a, () => {
      fill(L.brand, primary);
      const { x, y, w } = L.brand;
      fill(box(x + w * 0.3, y + w * 0.3, w * 0.4, w * 0.4, w * 0.2), '#ffffff');
    });
  };

  const header = () => {
    const minutes = 41 + Math.floor(t / 20);
    write(`9:${minutes}`, L.clock.x, L.clock.y + L.clock.h / 2, L.clock.f, text, 700);
    fade(L.title.a, () => write(data.title, L.title.x, L.title.y + L.title.h / 2, L.title.f, text, 900, 'left', L.title.w));
    fade(L.avatar.a, () => {
      const g = c.createLinearGradient(L.avatar.x, L.avatar.y, L.avatar.x + L.avatar.w, L.avatar.y + L.avatar.h);
      g.addColorStop(0, accent);
      g.addColorStop(1, primary);
      fill(L.avatar, g);
      write(data.title.trim().charAt(0).toUpperCase(), L.avatar.x + L.avatar.w / 2, L.avatar.y + L.avatar.h / 2, L.avatar.h * 0.52, inkOn(primary), 900, 'center');
    });
  };

  const grow = 1 - 0.16 * Math.pow(1 - clamp(t / 3.2), 3);
  const hero = () => {
    fade(L.hero.a, () => fill(L.hero, card));
    write(data.valueLabel, L.heroLabel.x, L.heroLabel.y + L.heroLabel.h / 2, L.heroLabel.f, muted, 500, 'left', L.heroLabel.w);
    write(countText(data.value, grow), L.heroValue.x, L.heroValue.y + L.heroValue.h / 2, L.heroValue.f, text, 900, 'left', L.heroValue.w);
    fade(L.delta.a, () => {
      fill(L.delta, alpha(primary, 0.2));
      write('+18%', L.delta.x + L.delta.w / 2, L.delta.y + L.delta.h / 2, L.delta.f, light ? primary : mixHex(primary, '#ffffff', 0.35), 700, 'center');
    });
    const b = L.chart;
    c.save();
    c.beginPath();
    c.roundRect(b.x, b.y, b.w, b.h, [0, 0, Math.min(b.r, b.h / 2), Math.min(b.r, b.h / 2)]);
    c.clip();
    c.strokeStyle = line;
    c.lineWidth = 0.007;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(b.x, b.y + b.h * (0.16 + i * 0.27));
      c.lineTo(b.x + b.w, b.y + b.h * (0.16 + i * 0.27));
      c.stroke();
    }
    // A linha corre para a esquerda e a ponta fica sempre à vista, com o ponto pulsando.
    const tip = b.x + b.w * 0.88;
    const yAt = (x: number) => b.y + b.h * (0.92 - 0.8 * clamp(series(t * 0.9 + ((x - tip) / b.w) * 5.2)));
    const trace = () => {
      c.beginPath();
      for (let i = 0; i <= 64; i++) c.lineTo(lerp(b.x - 0.02, tip, i / 64), yAt(lerp(b.x - 0.02, tip, i / 64)));
    };
    trace();
    c.lineTo(tip, b.y + b.h);
    c.lineTo(b.x - 0.02, b.y + b.h);
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, alpha(primary, 0.5));
    g.addColorStop(1, alpha(primary, 0.02));
    c.fillStyle = g;
    c.fill();
    trace();
    c.strokeStyle = primary;
    c.lineWidth = 0.026;
    c.lineJoin = 'round';
    c.stroke();
    const beat = (t * 1.1) % 1;
    c.beginPath();
    c.arc(tip, yAt(tip), 0.03 + 0.09 * beat, 0, Math.PI * 2);
    c.fillStyle = alpha(primary, 0.45 * (1 - beat));
    c.fill();
    c.beginPath();
    c.arc(tip, yAt(tip), 0.036, 0, Math.PI * 2);
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineWidth = 0.014;
    c.stroke();
    c.restore();
  };

  const metrics = () => {
    for (let i = 0; i < METRICS; i++) {
      const b = L[`metric${i}`];
      const m = data.metrics[i];
      if (!m) continue;
      fade(b.a, () => {
        fill(b, card);
        const pad = Math.min(0.07, b.w * 0.16);
        write(m.label, b.x + pad, b.y + b.h * 0.27, b.f, muted, 500, 'left', b.w - pad * 2);
        write(countText(m.value, grow), b.x + pad, b.y + b.h * 0.55, b.f * 2, text, 900, 'left', b.w - pad * 2);
        const track = box(b.x + pad, b.y + b.h * 0.8, b.w - pad * 2, 0.024, 0.012);
        fill(track, line);
        const level = 0.45 + 0.16 * i + 0.09 * Math.sin(t * 1.3 + i * 2.1);
        fill({ ...track, w: track.w * level }, i === 1 ? accent : primary);
      });
    }
  };

  const list = () => {
    fade(L.list.a, () => fill(L.list, card));
    const status = L.status.a;
    fade(L.listHead.a, () => {
      const y = L.listHead.y + L.listHead.h / 2;
      write('Cliente', L.listHead.x, y, L.listHead.f, muted, 500);
      write('Situação', L.listHead.x + L.listHead.w * 0.49, y, L.listHead.f, muted, 500);
      write('Valor', L.listHead.x + L.listHead.w, y, L.listHead.f, muted, 500, 'right');
    });
    const ping = t * 0.8;
    for (let i = 0; i < ROWS; i++) {
      const b = L[`row${i}`];
      const row = data.rows[i];
      if (!row) continue;
      fade(b.a, () => {
        const y = b.y + b.h / 2;
        // Um brilho percorre as linhas: sempre há algo acontecendo na lista.
        const glow = Math.floor(ping) % 3 === i ? Math.sin((ping % 1) * Math.PI) : 0;
        if (glow > 0) fill({ ...b, x: b.x - 0.035, w: b.w + 0.07, y: b.y + 0.01, h: b.h - 0.02 }, alpha(primary, 0.17 * glow));
        if (i) {
          c.fillStyle = line;
          c.fillRect(b.x, b.y, b.w, 0.006);
        }
        const d = Math.min(lerp(0.125, 0.11, status), b.h * 0.66);
        fill(box(b.x, y - d / 2, d, d, d / 2), i % 2 ? alpha(accent, 0.9) : alpha(primary, 0.9));
        write(row.name.trim().charAt(0).toUpperCase(), b.x + d / 2, y, d * 0.56, inkOn(i % 2 ? accent : primary), 900, 'center');
        write(row.name, b.x + d + 0.05, y, b.f, text, 500, 'left', lerp(b.w * 0.5, b.w * 0.49 - d - 0.07, status));
        fade(status, () => {
          const paid = Math.floor(t * 0.55 + 1) % ROWS >= i;
          const pill = box(b.x + b.w * 0.49, y - 0.041, 0.2, 0.082, 0.041);
          fill(pill, paid ? 'rgba(34,197,94,.2)' : alpha(accent, 0.2));
          write(paid ? 'Pago' : 'Novo', pill.x + pill.w / 2, y, 0.046, paid ? (light ? '#15803d' : '#4ade80') : light ? text : accent, 700, 'center');
        });
        write(row.value, b.x + b.w, y, b.f, text, 700, 'right', b.w * 0.34);
      });
    }
  };

  /** Imagem do usuário cobrindo a tela, sem distorcer. */
  const picture = (image: NonNullable<ScreenScene['from']['image']>, zoom: number) => {
    const s = Math.max(size.w / image.width, size.h / image.height) * zoom;
    c.drawImage(image, (size.w - image.width * s) / 2, (size.h - image.height * s) / 2, image.width * s, image.height * s);
  };

  const ui = () => {
    c.fillStyle = light ? bg : mixHex(bg, surface, 0.35);
    c.fillRect(0, 0, size.w, size.h);
    hero();
    metrics();
    list();
    navigation();
    header();
  };
  const face = (image?: ScreenScene['from']['image']) => (image ? picture(image, 1) : ui());
  face(from.image);
  if (from.image !== to.image) {
    // Conteúdo próprio de um lado só: o novo se funde ao antigo no trecho mais rápido e assenta de leve no tamanho certo.
    // Recorte em círculo entre duas telas parecidas dava cara de defeito.
    const open = smooth((p - 0.2) / 0.32);
    if (open > 0) {
      const s = 1 + 0.1 * (1 - smooth((p - 0.2) / 0.6));
      c.save();
      c.globalAlpha *= open;
      c.translate(size.w / 2, size.h / 2);
      c.scale(s, s);
      c.translate(-size.w / 2, -size.h / 2);
      face(to.image);
      c.restore();
    }
  }
};
