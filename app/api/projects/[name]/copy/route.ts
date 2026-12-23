import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../../../lib/server/http';
import { copyProject } from '../../../../../lib/server/projects';

export const dynamic = 'force-dynamic';

/** "Usar este modelo": cria um projeto novo igual e devolve o nome dele. */
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    assertSameOrigin(req);
    return NextResponse.json({ name: await copyProject((await params).name) });
  } catch (e) {
    return fail(e);
  }
}
