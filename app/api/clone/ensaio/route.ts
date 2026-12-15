import { spawn } from 'node:child_process';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertSameOrigin, fail } from '../../../../lib/server/http';
import { orderSchema } from '../../../../src/clone/store';
import { freeName } from '../../../../src/project/jobs';
import { ProjectError } from '../../../../src/project/store';

export const dynamic = 'force-dynamic';

// Aprovação e gastos nunca vêm da tela: só o servidor escreve esses campos.
const bodySchema = z.object({ title: z.string().trim().min(1).max(80), order: orderSchema.omit({ approvedUsd: true, spent: true }) });

/** Em processo à parte: o modelo usa a biblioteca visual (React), que o servidor do Next não deixa importar numa rota. */
const rehearse = (root: string, input: unknown) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', path.join(root, 'scripts', 'clone-ensaio.ts')], { cwd: root, windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (d) => (err = (err + d).slice(-500)));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(err.trim() || 'Não consegui montar o ensaio'))));
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(input));
  });

/** Monta o ensaio: vídeo completo, sem voz nem rosto gerados. Não gasta nada. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) throw new ProjectError('Confira o título e o roteiro', 400);
    const { title, order } = parsed.data;
    const root = process.cwd();
    const name = freeName(root, title);
    await rehearse(root, { name, title, order });
    return NextResponse.json({ name });
  } catch (e) {
    return fail(e);
  }
}
