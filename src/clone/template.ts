/**
 * Modelo "anúncio": monta cards, câmera, legenda e sons a partir das palavras com tempo.
 * Serve para o clone e para qualquer gravação já transcrita. Função pura: devolve um projeto novo.
 */
import { overlays as registry } from '../library/registry';
import { AUTO_PREFIX, autoSfx } from '../project/auto-sfx';
import type { Overlay, Project, Word } from '../project/schema';
import { outputDuration, outputWords } from '../project/time';
import { chunkWords, suggestCard, type Card } from './script';

export type TemplateOptions = {
  /** Um card por frase. Faltando ou com outra quantidade de frases, vale a sugestão automática. */
  cards?: Card[];
  /** Foto em public/ para o cartão de identidade. */
  photo?: string;
  /** true quando o rosto é gerado: o visor avisa que o vídeo é de IA. */
  clone?: boolean;
};

const bare = (s: string) => s.replace(/^["“(]+|[.,!?;:…"”)]+$/g, '');
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ART_BY_WORD: [RegExp, string][] = [
  [/grava/i, 'gravacao'],
  [/c[âa]mera|foto/i, 'camera'],
  [/est[úu]dio|cen[áa]rio|microfone/i, 'estudio'],
  [/edi[tçc]/i, 'edicao'],
  [/caro|dinheiro|pagar|custo|mensalidade/i, 'dinheiro'],
  [/tempo|hora|esper|demor/i, 'tempo'],
];

const BUTTONS: [RegExp, string][] = [
  [/saiba mais/i, 'Saiba mais'],
  [/link/i, 'Link na bio'],
  [/coment/i, 'Comente aqui'],
  [/chama|whats/i, 'Chame no WhatsApp'],
];

const overlayFor = (card: Card, phrase: string, step: number, opts: TemplateOptions): { type: string; props: Record<string, unknown> } | null => {
  const words = phrase.split(' ');
  switch (card) {
    case 'nenhum':
      return null;
    case 'visor':
      return { type: 'adHud', props: opts.clone ? { label: 'IA', info: 'Vídeo gerado com IA' } : {} };
    case 'etapa':
      return {
        type: 'adStep',
        props: {
          title: `Etapa ${step}`,
          lead: capital(words.slice(0, -1).join(' ')),
          accent: bare(words[words.length - 1]),
          art: ART_BY_WORD.find(([re]) => re.test(phrase))?.[1] ?? 'nenhum',
        },
      };
    case 'comparativo':
      // Entra zerado de propósito: os números são de quem edita, nunca inventados aqui.
      return { type: 'adCompare', props: { title: 'Preencha os números', before: '1', after: '2', rows: [{ label: 'Sua medida', from: 0, to: 0 }] } };
    case 'identidade':
      return { type: 'adIdentity', props: opts.clone ? { src: opts.photo ?? '' } : { src: opts.photo ?? '', lead: 'Quem fala com você', accent: bare(words[words.length - 1]), label: '' } };
    case 'pedido':
      return { type: 'adPrompt', props: { text: opts.clone ? 'Crie um vídeo com o meu clone' : bare(phrase) } };
    case 'botao':
      return { type: 'adCta', props: { text: BUTTONS.find(([re]) => re.test(phrase))?.[1] ?? 'Saiba mais' } };
  }
};

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export const applyAdTemplate = (project: Project, opts: TemplateOptions = {}): Project => {
  const phrases = chunkWords(outputWords(project), (w) => w.text.trim());
  const total = outputDuration(project);
  const chosen = opts.cards?.length === phrases.length ? opts.cards : undefined;

  const overlays: Overlay[] = [];
  const camera: Project['camera'] = [];
  let step = 0;
  phrases.forEach((words, i) => {
    const text = words.map((w) => w.text.trim()).join(' ');
    const card = chosen?.[i] ?? suggestCard(text, i);
    const start = r3(i === 0 ? 0 : Math.max(0, words[0].start - 0.08));
    const last = i === phrases.length - 1;
    // O card fica até a próxima frase, mas não atravessa uma pausa longa.
    const until = last ? total : Math.min(phrases[i + 1][0].start - 0.08, words[words.length - 1].end + 0.6);
    const end = r3(Math.min(total, Math.max(until, start + 0.6)));
    if (card === 'etapa') step++;
    const made = overlayFor(card, text, step, opts);
    if (made) {
      const id = `o-${made.type}-${i + 1}`;
      overlays.push({ id, type: made.type, start, end, layer: 1, props: registry[made.type].schema.parse(made.props) });
    }
    if (i % 2 === 1 && end - start > 0.8) {
      camera.push({ id: `c-zoom-${i + 1}`, type: 'punchZoom', start, end, props: { zoom: 1.1, focusX: 0.5, focusY: 0.35 } });
    }
  });

  const next: Project = {
    ...project,
    style: { preset: 'anuncio' },
    captions: { ...project.captions, enabled: true, position: 'center', maxWords: 3, uppercase: true, highlight: 'karaoke' },
    overlays,
    camera,
    transitions: [],
  };
  return { ...next, sfx: autoSfx(next, 0.45) };
};

/** Corta as pausas longas entre as palavras (tempo do vídeo gerado). */
export const cutsFromWords = (words: Word[], duration: number, minPause = 0.45, pad = 0.14): Project['cuts'] => {
  if (!words.length) return [{ start: 0, end: duration }];
  const cuts: Project['cuts'] = [];
  let start = Math.max(0, words[0].start - pad);
  words.forEach((w, i) => {
    const next = words[i + 1];
    if (next && next.start - w.end > minPause) {
      cuts.push({ start: r3(start), end: r3(w.end + pad) });
      start = next.start - pad;
    }
  });
  cuts.push({ start: r3(start), end: r3(Math.min(duration, words[words.length - 1].end + 0.5)) });
  return cuts;
};

/**
 * Leva o que foi ajustado no ensaio para os tempos da voz de verdade: cada palavra é uma âncora,
 * e o que está entre duas palavras anda junto com elas.
 */
export const retime = (project: Project, from: Word[], to: Word[]): Project => {
  if (from.length !== to.length) throw new Error('O roteiro mudou depois do ensaio. Monte o ensaio de novo antes de gerar.');
  if (!from.length) return project;
  const a = from.flatMap((w) => [w.start, w.end]);
  const b = to.flatMap((w) => [w.start, w.end]);
  const map = (t: number) => {
    if (t <= a[0]) return Math.max(0, r3(a[0] ? (t / a[0]) * b[0] : b[0]));
    const n = a.length - 1;
    if (t >= a[n]) return r3(b[n] + (t - a[n]));
    const i = a.findIndex((x, k) => k > 0 && x >= t);
    const span = a[i] - a[i - 1];
    return r3(span ? b[i - 1] + ((t - a[i - 1]) / span) * (b[i] - b[i - 1]) : b[i]);
  };
  const range = <T extends { start: number; end: number }>(x: T): T => ({ ...x, start: map(x.start), end: map(x.end) });
  const next: Project = {
    ...project,
    overlays: project.overlays.map(range),
    camera: project.camera.map(range),
    transitions: project.transitions.map((x) => ({ ...x, at: map(x.at) })),
    sfx: project.sfx.map((x) => ({ ...x, at: map(x.at) })),
    notes: project.notes.map((x) => ({ ...x, start: map(x.start), end: x.end === undefined ? undefined : map(x.end) })),
  };
  return next;
};

export { AUTO_PREFIX };
