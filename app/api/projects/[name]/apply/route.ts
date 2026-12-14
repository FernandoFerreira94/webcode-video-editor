import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../../../lib/server/http';
import { readProject } from '../../../../../lib/server/projects';
import { startClaude } from '../../../../../src/project/jobs';

export const dynamic = 'force-dynamic';

/**
 * Chama o Claude Code em modo não interativo, só com as ferramentas do MCP do editor.
 * Corpo: { ask } com um pedido livre, { build: true } para montar o motion inteiro,
 * ou vazio para aplicar as notas enviadas (esse disparo automático depende de CLAUDE_AUTOAPPLY=1).
 */
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    assertSameOrigin(req);
    const { ask, build } = (await req.json().catch(() => ({}))) as { ask?: string; build?: boolean };
    const { project } = await readProject(name);
    const rules = `Use só as ferramentas do servidor MCP video-editor, no projeto "${name}", seguindo o CLAUDE.md. Não gaste créditos.`;
    const end = 'Confira com render_frame os momentos alterados. Termine com uma frase curta, em português, dizendo o que mudou.';

    if (build) return NextResponse.json({ started: true, job: startClaude(process.cwd(), name, `${rules} Gere o motion completo do vídeo: get_transcript, get_library, edit_project e auto_sfx. ${end}`) });
    if (ask?.trim()) return NextResponse.json({ started: true, job: startClaude(process.cwd(), name, `${rules} Pedido do Fernando: ${ask.trim().slice(0, 4000)}\n\nFaça só o que foi pedido. ${end}`) });

    const prompt = `aplica as notas enviadas do projeto ${name}`;
    if (!project.notes.some((n) => n.status === 'sent')) return NextResponse.json({ started: false, prompt, reason: 'Nenhuma nota enviada' });
    if (process.env.CLAUDE_AUTOAPPLY !== '1') return NextResponse.json({ started: false, prompt, reason: 'autoapply desligado' });
    const job = startClaude(process.cwd(), name, `${rules} Aplique todas as notas com status "sent": list_notes, get_project, edit_project e, no fim, resolve_notes (applied ou rejected, com uma frase). ${end}`);
    return NextResponse.json({ started: true, prompt, job });
  } catch (e) {
    return fail(e);
  }
}
