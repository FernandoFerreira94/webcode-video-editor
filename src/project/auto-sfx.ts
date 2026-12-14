import type { Project } from './schema';
import { overlays } from '../library/registry';
import { transitions } from '../library/transitions';
import { cameraMoves } from '../library/camera';

export const AUTO_PREFIX = 'auto-';

/**
 * Sons automáticos: cada elemento ganha o som padrão do seu tipo, no momento em que entra.
 * Sons colocados à mão (id sem o prefixo "auto-") são mantidos.
 * Evita empilhar: dois sons automáticos a menos de 0,15 s um do outro viram um só.
 */
export const autoSfx = (project: Project, volume = 0.6): Project['sfx'] => {
  const manual = project.sfx.filter((s) => !s.id.startsWith(AUTO_PREFIX));
  const candidates: { at: number; sound: string; from: string }[] = [];

  for (const o of project.overlays) {
    const def = overlays[o.type];
    const sound = typeof def?.sfx === 'function' ? def.sfx(o.props) : def?.sfx;
    if (sound) candidates.push({ at: o.start, sound, from: o.id });
  }
  for (const t of project.transitions) {
    const sound = transitions[t.type]?.sfx;
    // o som começa um pouco antes do corte para "puxar" a transição
    if (sound) candidates.push({ at: Math.max(0, t.at - t.duration / 2), sound, from: t.id });
  }
  for (const c of project.camera) {
    const sound = cameraMoves[c.type]?.sfx;
    if (sound) candidates.push({ at: c.start, sound, from: c.id });
  }

  candidates.sort((a, b) => a.at - b.at);
  const auto: Project['sfx'] = [];
  for (const c of candidates) {
    const last = auto[auto.length - 1];
    if (last && c.at - last.at < 0.15) continue;
    auto.push({ id: `${AUTO_PREFIX}${c.from}`, src: `sfx/${c.sound}.wav`, at: Math.round(c.at * 1000) / 1000, volume });
  }
  return [...manual, ...auto];
};
