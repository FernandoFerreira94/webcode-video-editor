import { Easing } from 'remotion';
import { overlays } from '../library/registry';
import { FRAMES } from '../library/scenes/base';
import type { Overlay, Project } from './schema';

export type VideoFrame = {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  focusY: number;
  /** 0 = tela cheia, 1 = encaixado no cenário */
  p: number;
  /** 1 = rosto na metade de cima: a legenda sobe junto, para o elemento caber embaixo */
  lift: number;
};

const FULL: VideoFrame = { x: 0, y: 0, w: 1, h: 1, radius: 0, focusY: 0.5, p: 0, lift: 0 };
const ENTER = 0.55;
const EXIT = 0.35;
/** Cenários mais próximos que isto contam como emendados: o vídeo vai de um encaixe ao outro sem voltar à tela cheia. */
const JOIN = 0.05;

export const isScene = (o: Overlay) => Boolean(overlays[o.type]?.scene);

export const sceneList = (project: Project) => project.overlays.filter(isScene).sort((a, b) => a.start - b.start);

export const joined = (a: Overlay | undefined, b: Overlay | undefined) => Boolean(a && b && Math.abs(b.start - a.end) <= JOIN);

const wantedFit = (o: Overlay): keyof typeof FRAMES => {
  const parsed = overlays[o.type].schema.safeParse(o.props);
  return parsed.success ? parsed.data.video : o.props.video;
};

/** O cenário quer trocar o fundo, mas o vídeo do projeto ainda não foi recortado. */
export const needsCutout = (project: Project, o: Overlay) => isScene(o) && wantedFit(o) === 'recorte' && !project.source?.cutoutSrc;

/** Encaixe pedido pelo cenário. O recorte só vale quando o vídeo sem fundo já existe. */
const fitOf = (project: Project, o: Overlay): keyof typeof FRAMES => {
  const fit = wantedFit(o);
  return !FRAMES[fit] || needsCutout(project, o) ? 'cartao' : fit;
};

const frameOf = (project: Project, o: Overlay): VideoFrame => {
  const fit = fitOf(project, o);
  return { ...FRAMES[fit], focusY: Number(o.props.focusY ?? 0.5), p: fit === 'recorte' ? 0 : 1, lift: fit === 'topo' ? 1 : 0 };
};

const mix = (a: VideoFrame, b: VideoFrame, p: number): VideoFrame => {
  const m = (k: keyof VideoFrame) => a[k] + (b[k] - a[k]) * p;
  return { x: m('x'), y: m('y'), w: m('w'), h: m('h'), radius: m('radius'), focusY: m('focusY'), p: m('p'), lift: m('lift') };
};

/** Encaixe do vídeo no segundo `t` do vídeo final. Fora de cenário, tela cheia. */
export const videoFrame = (project: Project, t: number): VideoFrame => {
  const scenes = sceneList(project);
  const i = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) return FULL;
  const s = scenes[i];
  const from = joined(scenes[i - 1], s) ? frameOf(project, scenes[i - 1]) : FULL;
  const enter = Easing.out(Easing.poly(4))(Math.min(1, (t - s.start) / ENTER));
  const now = mix(from, frameOf(project, s), enter);
  if (joined(s, scenes[i + 1])) return now;
  const left = (s.end - t) / EXIT;
  return left >= 1 ? now : mix(now, FULL, Easing.inOut(Easing.cubic)(1 - left));
};

const FADE = 0.35;
/** O navegador leva um instante para abrir o vídeo transparente: ele é montado antes de aparecer. */
const PRELOAD = 1;

/**
 * Troca de fundo no segundo `t`. `active`: a pessoa recortada aparece na frente do cenário.
 * `opacity`: do cenário, que surge sobre o vídeo original em vez de trocar seco. `mounted`: já pode carregar.
 */
export const cutoutAt = (project: Project, t: number): { active: boolean; opacity: number; mounted: boolean } => {
  const scenes = sceneList(project);
  const cut = (s: Overlay) => fitOf(project, s) === 'recorte';
  const mounted = scenes.some((s) => t >= s.start - PRELOAD && t < s.end && cut(s));
  const i = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0 || !cut(scenes[i])) return { active: false, opacity: 1, mounted };
  const s = scenes[i];
  const enter = joined(scenes[i - 1], s) ? 1 : (t - s.start) / FADE;
  const leave = joined(s, scenes[i + 1]) ? 1 : (s.end - t) / FADE;
  return { active: true, opacity: Math.max(0, Math.min(1, enter, leave)), mounted };
};
