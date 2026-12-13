import { NextResponse } from 'next/server';
import { ProjectError, projectMtime, readProject, writeProject } from '../../../../lib/server/projects';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ name: string }> };

const fail = (e: unknown) => {
  const status = e instanceof ProjectError ? e.status : 500;
  const message = e instanceof Error ? e.message : 'Erro inesperado';
  return NextResponse.json({ error: message }, { status });
};

/** GET ?meta=1 devolve só o mtime (usado para detectar mudanças feitas por fora, ex.: pelo Claude). */
export async function GET(req: Request, { params }: Ctx) {
  try {
    const { name } = await params;
    if (new URL(req.url).searchParams.get('meta')) {
      return NextResponse.json({ mtime: await projectMtime(name) });
    }
    return NextResponse.json(await readProject(name));
  } catch (e) {
    return fail(e);
  }
}

/** PUT grava o projeto. Envie baseMtime para evitar sobrescrever uma mudança feita por fora. */
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { name } = await params;
    const body = (await req.json()) as { project: unknown; baseMtime?: number; force?: boolean };
    if (!body.force && body.baseMtime !== undefined) {
      const current = await projectMtime(name).catch(() => undefined);
      if (current !== undefined && current > body.baseMtime + 1) {
        return NextResponse.json({ error: 'O projeto mudou por fora', mtime: current }, { status: 409 });
      }
    }
    const mtime = await writeProject(name, body.project);
    return NextResponse.json({ mtime });
  } catch (e) {
    return fail(e);
  }
}
