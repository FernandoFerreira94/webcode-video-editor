import { NextResponse } from 'next/server';
import { ProjectError } from '../../src/project/store';

export const fail = (e: unknown) =>
  NextResponse.json({ error: e instanceof Error ? e.message : 'Erro inesperado' }, { status: e instanceof ProjectError ? e.status : 500 });

/** Bloqueia outro site aberto no navegador de disparar tarefas neste PC (o editor não tem login). */
export const assertSameOrigin = (req: Request) => {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') throw new ProjectError('Pedido recusado: origem diferente do editor', 403);
};
