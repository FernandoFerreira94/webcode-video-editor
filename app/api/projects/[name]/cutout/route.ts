import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../../../lib/server/http';
import { startCutout } from '../../../../../src/project/jobs';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    assertSameOrigin(req);
    return NextResponse.json({ job: startCutout(process.cwd(), (await params).name) });
  } catch (e) {
    return fail(e);
  }
}
