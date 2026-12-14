import fs from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../lib/server/http';
import { startPrepare, VIDEO_EXT } from '../../../src/project/jobs';
import { ProjectError } from '../../../src/project/store';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 4 * 1024 ** 3;

/** Recebe o bruto no corpo do pedido (?file=nome.mp4) e grava direto no disco, sem carregar na memória. */
export async function POST(req: Request) {
  let target = '';
  try {
    assertSameOrigin(req);
    const fileName = new URL(req.url).searchParams.get('file') ?? '';
    const ext = path.extname(fileName).toLowerCase();
    if (!VIDEO_EXT.includes(ext)) throw new ProjectError(`Envie um vídeo (${VIDEO_EXT.join(', ')})`, 400);
    if (!req.body) throw new ProjectError('Nenhum arquivo recebido', 400);
    const dir = path.join(process.cwd(), 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    target = path.join(dir, `${crypto.randomUUID()}${ext}`);
    let bytes = 0;
    const limit = new Transform({
      transform(chunk, _enc, cb) {
        bytes += chunk.length;
        cb(bytes > MAX_BYTES ? new ProjectError('Vídeo grande demais (máx. 4 GB)', 413) : null, chunk);
      },
    });
    await pipeline(Readable.fromWeb(req.body as never), limit, fs.createWriteStream(target));
    if (!bytes) throw new ProjectError('O arquivo está vazio', 400);
    return NextResponse.json(startPrepare(process.cwd(), target, path.basename(fileName, path.extname(fileName))));
  } catch (e) {
    if (target) fs.rmSync(target, { force: true });
    return fail(e);
  }
}
