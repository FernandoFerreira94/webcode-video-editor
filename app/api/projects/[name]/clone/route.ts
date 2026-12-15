import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../../../lib/server/http';
import { approve, remainingCost } from '../../../../../src/clone/order';
import { createCloneStore, spentUsd } from '../../../../../src/clone/store';
import { readJob, startClone } from '../../../../../src/project/jobs';
import { ProjectError } from '../../../../../src/project/store';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ name: string }> };

const missingKeys = () => (['ELEVENLABS_API_KEY', 'HEYGEN_API_KEY'] as const).filter((k) => !process.env[k]);

/** O que falta pagar para gerar este vídeo. `clone: null` quando o projeto não veio do Clone. */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { name } = await params;
    const root = process.cwd();
    const clones = createCloneStore(root);
    const order = clones.readOrder(name);
    if (!order) return NextResponse.json({ clone: null });
    const profile = clones.readProfile(order.profileId);
    return NextResponse.json({
      clone: {
        profile: profile.name,
        ready: Boolean(profile.avatarId && profile.voiceId),
        cost: remainingCost(root, name, order),
        spent: spentUsd(order),
        budget: order.budgetUsd,
        missingKeys: missingKeys(),
      },
    });
  } catch (e) {
    return fail(e);
  }
}

/** GASTA CRÉDITOS: registra o valor que a pessoa viu e aprovou e inicia a geração. Corpo: { usd }. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    const { name } = await params;
    const root = process.cwd();
    const { usd } = (await req.json().catch(() => ({}))) as { usd?: unknown };
    if (typeof usd !== 'number') throw new ProjectError('Falta o valor aprovado', 400);
    const missing = missingKeys();
    if (missing.length) throw new ProjectError(`Falta ${missing.join(' e ')} no arquivo .env.local do editor`, 409);
    if (readJob(root, name)?.state === 'running') throw new ProjectError('Este projeto já tem uma tarefa em andamento', 409);
    approve(root, name, usd);
    return NextResponse.json({ job: startClone(root, name) });
  } catch (e) {
    return fail(e);
  }
}
