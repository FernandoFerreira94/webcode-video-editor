import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};

/** Entrega um arquivo do disco com suporte a Range (sem ele o player não consegue pular no vídeo). */
export const serveFile = (req: Request, file: string, downloadName?: string): Response => {
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile()) return new Response('Não encontrado', { status: 404 });
  const headers: Record<string, string> = {
    'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'accept-ranges': 'bytes',
    'cache-control': 'no-cache',
    'last-modified': stat.mtime.toUTCString(),
    ...(downloadName ? { 'content-disposition': `attachment; filename="${downloadName}"` } : {}),
  };
  const m = req.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  let start = 0;
  let end = stat.size - 1;
  if (m && (m[1] || m[2])) {
    start = m[1] ? Number(m[1]) : Math.max(0, stat.size - Number(m[2]));
    end = m[1] && m[2] ? Math.min(Number(m[2]), end) : end;
    if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${stat.size}` } });
    headers['content-range'] = `bytes ${start}-${end}/${stat.size}`;
  }
  headers['content-length'] = String(end - start + 1);
  const status = headers['content-range'] ? 206 : 200;
  if (req.method === 'HEAD' || !stat.size) return new Response(null, { status, headers });
  return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream, { status, headers });
};
