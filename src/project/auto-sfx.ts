import type { Project } from './schema';
import { overlays } from '../library/registry';
import { transitions } from '../library/transitions';
import { cameraMoves } from '../library/camera';

/**
 * Segundos até o ponto mais forte de cada som de transição. O pico tem que cair no corte:
 * um impacto bate logo no começo, um whoosh cresce antes. O teste confere com os arquivos.
 */
export const SFX_PEAK: Record<string, number> = {
  bolha: 0.04, boom: 0.16, elastico: 0.02, fogo: 0.59, glitch: 0.05, gota: 0.02, harpa: 0.38, impact: 0.02, laser: 0.02,
  'obturador-triplo': 0.01, 'pop-grave': 0.02, rufar: 0.6, scanner: 0.18, shimmer: 0.59, 'sub-hit': 0.02, swipe: 0.09, swish: 0.06,
  'swish-duplo': 0.08, thud: 0.02, 'tv-desliga': 0.01, whoosh: 0.33, 'whoosh-giro': 0.29, 'whoosh-grave': 0.43, 'whoosh-longo': 0.64,
  'whoosh-suave': 0.49, zap: 0.02,
};

export const AUTO_PREFIX = 'auto-';

/**
 * Sons automáticos: cada elemento ganha o som padrão do seu tipo, no momento em que entra.
 * Elemento com ação no meio (clique, viagem da câmera) ganha também um som em cada uma.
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
    if (!def?.cues) continue;
    const parsed = def.schema.safeParse(o.props);
    if (!parsed.success) continue;
    def.cues(parsed.data, o.end - o.start).forEach((cue, i) => {
      const at = o.start + cue.at;
      // Clique marcado para depois que o elemento já saiu não faz som.
      if (at >= o.end) return;
      candidates.push({ at: Math.max(0, at - (cue.peak ? SFX_PEAK[cue.sfx] ?? 0 : 0)), sound: cue.sfx, from: `${o.id}-${i + 1}` });
    });
  }
  for (const t of project.transitions) {
    const sound = transitions[t.type]?.sfx;
    if (sound) candidates.push({ at: Math.max(0, t.at - (SFX_PEAK[sound] ?? t.duration / 2)), sound, from: t.id });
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
