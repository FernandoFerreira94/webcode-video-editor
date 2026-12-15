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
};

const FULL: VideoFrame = { x: 0, y: 0, w: 1, h: 1, radius: 0, focusY: 0.5, p: 0 };
const ENTER = 0.55;
const EXIT = 0.35;
/** Cenários mais próximos que isto contam como emendados: o vídeo vai de um encaixe ao outro sem voltar à tela cheia. */
const JOIN = 0.05;

export const isScene = (o: Overlay) => Boolean(overlays[o.type]?.scene);

export const sceneList = (project: Project) => project.overlays.filter(isScene).sort((a, b) => a.start - b.start);

export const joined = (a: Overlay | undefined, b: Overlay | undefined) => Boolean(a && b && Math.abs(b.start - a.end) <= JOIN);

const frameOf = (o: Overlay): VideoFrame => {
  const f = FRAMES[o.props.video as keyof typeof FRAMES] ?? FRAMES.cartao;
  return { ...f, focusY: Number(o.props.focusY ?? 0.5), p: 1 };
};

const mix = (a: VideoFrame, b: VideoFrame, p: number): VideoFrame => {
  const m = (k: keyof VideoFrame) => a[k] + (b[k] - a[k]) * p;
  return { x: m('x'), y: m('y'), w: m('w'), h: m('h'), radius: m('radius'), focusY: m('focusY'), p: m('p') };
};

/** Encaixe do vídeo no segundo `t` do vídeo final. Fora de cenário, tela cheia. */
export const videoFrame = (project: Project, t: number): VideoFrame => {
  const scenes = sceneList(project);
  const i = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) return FULL;
  const s = scenes[i];
  const from = joined(scenes[i - 1], s) ? frameOf(scenes[i - 1]) : FULL;
  const enter = Easing.out(Easing.poly(4))(Math.min(1, (t - s.start) / ENTER));
  const now = mix(from, frameOf(s), enter);
  if (joined(s, scenes[i + 1])) return now;
  const left = (s.end - t) / EXIT;
  return left >= 1 ? now : mix(now, FULL, Easing.inOut(Easing.cubic)(1 - left));
};
