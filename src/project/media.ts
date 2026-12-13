/**
 * Mídia do projeto (imagens, vídeos e sons em public/media e public/sfx).
 * Usado pelo editor (enviar arquivo) e pelo MCP (importar imagem gerada por IA a partir de uma URL).
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const KINDS: Record<string, 'image' | 'video' | 'audio'> = {
  '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image', '.gif': 'image', '.svg': 'image',
  '.mp4': 'video', '.mov': 'video', '.webm': 'video',
  '.mp3': 'audio', '.wav': 'audio', '.m4a': 'audio', '.ogg': 'audio',
};
const MIME_EXT: Record<string, string> = {
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'audio/mpeg': '.mp3', 'audio/wav': '.wav', 'audio/x-wav': '.wav',
};
export const MAX_BYTES = 80 * 1024 * 1024;

export type MediaItem = { src: string; kind: 'image' | 'video' | 'audio'; bytes: number };

export const safeFileName = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'arquivo';

export const listMedia = async (root: string): Promise<MediaItem[]> => {
  const out: MediaItem[] = [];
  for (const dir of ['media', 'sfx']) {
    const abs = path.join(root, 'public', dir);
    const files = await fs.readdir(abs).catch(() => []);
    for (const f of files) {
      const kind = KINDS[path.extname(f).toLowerCase()];
      if (!kind) continue;
      const st = await fs.stat(path.join(abs, f));
      out.push({ src: `${dir}/${f}`, kind, bytes: st.size });
    }
  }
  return out;
};

/** Grava bytes em public/media com nome seguro e sem sobrescrever. Devolve o caminho relativo a public/. */
export const saveMedia = async (root: string, fileName: string, data: Buffer, mime?: string): Promise<string> => {
  if (data.byteLength > MAX_BYTES) throw new Error('Arquivo grande demais (máx. 80 MB)');
  let base = safeFileName(fileName);
  let ext = path.extname(base).toLowerCase();
  if (!KINDS[ext] && mime && MIME_EXT[mime]) {
    ext = MIME_EXT[mime];
    base = `${base}${ext}`;
  }
  if (!KINDS[ext]) throw new Error('Tipo de arquivo não aceito (use imagem, vídeo ou áudio)');
  const dir = path.join(root, 'public', 'media');
  await fs.mkdir(dir, { recursive: true });
  let target = base;
  for (let i = 2; await fs.stat(path.join(dir, target)).then(() => true, () => false); i++) {
    target = `${path.basename(base, ext)}-${i}${ext}`;
  }
  await fs.writeFile(path.join(dir, target), data);
  return `media/${target}`;
};

/** Baixa uma imagem/áudio/vídeo de uma URL https (ex.: resultado de um gerador de imagem) para public/media. */
export const importFromUrl = async (root: string, url: string, fileName?: string): Promise<string> => {
  const u = new URL(url);
  if (u.protocol !== 'https:') throw new Error('Só aceito URLs https');
  const res = await fetch(u, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Download falhou: ${res.status}`);
  const mime = (res.headers.get('content-type') ?? '').split(';')[0].trim();
  if (!/^(image|video|audio)\//.test(mime)) throw new Error(`A URL não é imagem, vídeo ou áudio (${mime || 'sem tipo'})`);
  const len = Number(res.headers.get('content-length') ?? 0);
  if (len > MAX_BYTES) throw new Error('Arquivo grande demais (máx. 80 MB)');
  const data = Buffer.from(await res.arrayBuffer());
  return saveMedia(root, fileName ?? path.basename(u.pathname) ?? 'importado', data, mime);
};
