import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../../../lib/server/http';
import { serveFile } from '../../../../../lib/server/serve-file';
import { exportPath, startExport } from '../../../../../src/project/jobs';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ name: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    return NextResponse.json({ job: startExport(process.cwd(), (await params).name) });
  } catch (e) {
    return fail(e);
  }
}

/** Baixa o último MP4 exportado. */
export async function GET(req: Request, { params }: Ctx) {
  try {
    const { name } = await params;
    return serveFile(req, exportPath(process.cwd(), name), `${name}.mp4`);
  } catch (e) {
    return fail(e);
  }
}
