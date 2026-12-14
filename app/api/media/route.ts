import { NextResponse } from 'next/server';
import { listMedia, saveMedia } from '../../../src/project/media';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ media: await listMedia(process.cwd()) });
}

/** Envio de arquivo (imagem, vídeo ou áudio) para public/media. */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new Error('Envie o arquivo no campo "file"');
    const src = await saveMedia(process.cwd(), file.name, Buffer.from(await file.arrayBuffer()), file.type);
    return NextResponse.json({ src });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
