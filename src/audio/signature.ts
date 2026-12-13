import type { Project } from '../project/schema';

/** Identifica a configuração de voz usada para gerar o áudio (sem dependências de Node: serve no navegador). */
export const voiceSignature = (v: Project['voice']) => `${v.preset}:${v.pitch}`;
