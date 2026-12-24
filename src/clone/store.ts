/**
 * Dados do clone no disco, fora do git (rosto, voz e consentimento são dados pessoais):
 *  - clones/<id>/perfil.json + arquivo de consentimento
 *  - projects/<nome>/clone/pedido.json + voz e recibos de cada etapa
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { safeFileName, saveMedia } from '../project/media';
import { ProjectError } from '../project/store';
import { DEFAULT_PRICES, type Engine, type Prices, type VoiceModel } from './pricing';
import { CARDS } from './script';

const ID_RE = /^[\w-]{1,80}$/;
const CONSENT_EXT = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.mp4', '.mov', '.webm', '.mp3', '.wav', '.m4a'];
const CONSENT_MAX = 80 * 1024 * 1024;

export const profileSchema = z.object({
  id: z.string().regex(ID_RE),
  name: z.string().min(1).max(60),
  avatarId: z.string().max(200).default(''),
  voiceId: z.string().max(200).default(''),
  photo: z.string().default(''),
  consent: z.object({ person: z.string().min(3).max(120), file: z.string().min(1), at: z.string().datetime() }),
});
export type Profile = z.infer<typeof profileSchema>;

export const orderSchema = z.object({
  profileId: z.string().regex(ID_RE),
  phrases: z
    .array(z.object({ text: z.string().min(1), card: z.enum(CARDS), motion: z.string().max(200).default('') }))
    .min(1)
    .max(60),
  engine: z.enum(['heygen-avatar-6-turbo', 'heygen-avatar-6']).default('heygen-avatar-6-turbo'),
  // Pedido antigo, da época da ElevenLabs, passa para a voz da HeyGen.
  voiceModel: z.enum(['heygen-voice-1', 'heygen-voice-1-turbo']).default('heygen-voice-1').catch('heygen-voice-1'),
  budgetUsd: z.number().min(0).max(100).default(3),
  /** Valor que a pessoa aprovou na tela. Zero = nada aprovado. */
  approvedUsd: z.number().default(0),
  spent: z.array(z.object({ step: z.enum(['voz', 'video']), usd: z.number(), at: z.string() })).default([]),
});
export type Order = z.infer<typeof orderSchema>;

export const scriptOf = (o: Pick<Order, 'phrases'>) => o.phrases.map((p) => p.text).join(' ');
export const spentUsd = (o: Order) => o.spent.reduce((a, s) => a + s.usd, 0);

const writeJson = (file: string, data: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
};

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
};

export const createCloneStore = (root: string) => {
  const dirOf = (id: string) => {
    if (!ID_RE.test(id)) throw new ProjectError('Clone inválido', 400);
    return path.join(root, 'clones', id);
  };
  const workDir = (name: string) => {
    if (!ID_RE.test(name)) throw new ProjectError('Nome de projeto inválido', 400);
    return path.join(root, 'projects', name, 'clone');
  };

  const readProfile = (id: string): Profile => {
    const raw = readJson(path.join(dirOf(id), 'perfil.json'));
    if (!raw) throw new ProjectError('Clone não encontrado', 404);
    return profileSchema.parse(raw);
  };

  /** Bloqueia qualquer geração sem registro de consentimento com o arquivo presente no disco. */
  const requireConsent = (p: Profile) => {
    if (!fs.existsSync(path.join(dirOf(p.id), p.consent.file))) {
      throw new ProjectError(`Falta o arquivo de consentimento de ${p.consent.person}. Cadastre o clone de novo antes de gerar.`, 403);
    }
  };

  const listProfiles = (): Profile[] => {
    const dir = path.join(root, 'clones');
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && ID_RE.test(d.name))
      .flatMap((d) => {
        const p = profileSchema.safeParse(readJson(path.join(dir, d.name, 'perfil.json')));
        return p.success ? [p.data] : [];
      });
  };

  const createProfile = async (input: {
    name: string;
    person: string;
    avatarId?: string;
    voiceId?: string;
    consent?: { name: string; data: Buffer };
    photo?: { name: string; data: Buffer; mime?: string };
  }): Promise<Profile> => {
    const name = input.name.trim();
    const person = input.person.trim();
    if (!name) throw new ProjectError('Dê um nome ao clone', 400);
    if (person.length < 3) throw new ProjectError('Escreva o nome completo de quem autorizou', 400);
    if (!input.consent?.data.length) throw new ProjectError('Anexe o arquivo de consentimento (documento, áudio ou vídeo)', 400);
    const ext = path.extname(input.consent.name).toLowerCase();
    if (!CONSENT_EXT.includes(ext)) throw new ProjectError(`O consentimento precisa ser ${CONSENT_EXT.join(', ')}`, 400);
    if (input.consent.data.length > CONSENT_MAX) throw new ProjectError('Arquivo de consentimento grande demais (máx. 80 MB)', 413);

    const base = safeFileName(name).replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'clone';
    let id = base;
    for (let i = 2; fs.existsSync(dirOf(id)); i++) id = `${base}-${i}`;
    const photo = input.photo?.data.length ? await saveMedia(root, `clone-${id}${path.extname(input.photo.name)}`, input.photo.data, input.photo.mime) : '';
    const profile = profileSchema.parse({
      id,
      name,
      avatarId: input.avatarId?.trim() ?? '',
      voiceId: input.voiceId?.trim() ?? '',
      photo,
      consent: { person, file: `consentimento${ext}`, at: new Date().toISOString() },
    });
    fs.mkdirSync(dirOf(id), { recursive: true });
    fs.writeFileSync(path.join(dirOf(id), profile.consent.file), input.consent.data);
    writeJson(path.join(dirOf(id), 'perfil.json'), profile);
    return profile;
  };

  const readOrder = (name: string): Order | null => {
    const raw = readJson(path.join(workDir(name), 'pedido.json'));
    return raw ? orderSchema.parse(raw) : null;
  };
  const writeOrder = (name: string, order: Order) => writeJson(path.join(workDir(name), 'pedido.json'), orderSchema.parse(order));

  /** Recibo de uma etapa (voz-<chave>.json, video-<chave>.json): existe = não gerar nem pagar de novo. */
  const readReceipt = <T>(name: string, file: string) => readJson(path.join(workDir(name), file)) as T | null;
  const writeReceipt = (name: string, file: string, data: unknown) => writeJson(path.join(workDir(name), file), data);

  const prices = (): Prices => {
    const own = readJson(path.join(root, 'clones', 'precos.json')) as Partial<Prices> | null;
    const merge = <K extends Engine | VoiceModel>(base: Record<K, number>, extra?: Partial<Record<K, number>>) => ({ ...base, ...extra }) as Record<K, number>;
    const all: Prices = {
      videoPerMinute: merge(DEFAULT_PRICES.videoPerMinute, own?.videoPerMinute),
      voicePer1kChars: merge(DEFAULT_PRICES.voicePer1kChars, own?.voicePer1kChars),
    };
    // Preço inválido não pode virar "grátis" na conta do teto.
    for (const v of [...Object.values(all.videoPerMinute), ...Object.values(all.voicePer1kChars)]) {
      if (!(typeof v === 'number' && v > 0)) throw new ProjectError('clones/precos.json tem um preço inválido', 422);
    }
    return all;
  };

  return { readProfile, requireConsent, listProfiles, createProfile, readOrder, writeOrder, readReceipt, writeReceipt, prices, workDir };
};

export type CloneStore = ReturnType<typeof createCloneStore>;
