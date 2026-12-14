import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { readProject } from '../../../../../lib/server/projects';

export const dynamic = 'force-dynamic';

/**
 * Dispara o Claude Code em modo não interativo para aplicar as notas enviadas.
 * Desligado por padrão: ligue com CLAUDE_AUTOAPPLY=1 no .env.local.
 * O Claude só recebe as ferramentas do servidor MCP do editor (nada de shell ou arquivos).
 */
export async function POST(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const prompt = `aplica as notas enviadas do projeto ${name}`;
  try {
    const { project } = await readProject(name);
    const pending = project.notes.filter((n) => n.status === 'sent').length;
    if (!pending) return NextResponse.json({ started: false, prompt, reason: 'Nenhuma nota enviada' });
    if (process.env.CLAUDE_AUTOAPPLY !== '1') return NextResponse.json({ started: false, prompt, reason: 'autoapply desligado' });

    const root = process.cwd();
    const log = fs.openSync(path.join(root, 'projects', name, '.claude-apply.log'), 'a');
    const full = [
      `Use as ferramentas do servidor MCP video-editor para aplicar as notas com status "sent" do projeto "${name}".`,
      'Siga as regras de notas do CLAUDE.md: leia list_notes e get_project, aplique tudo com edit_project,',
      'confira com render_frame os momentos alterados e finalize com resolve_notes (applied ou rejected, com uma frase).',
    ].join(' ');
    // O prompt vai pela entrada padrão: assim nenhum argumento tem espaço (seguro também no Windows).
    const child = spawn('claude', ['-p', '--mcp-config', '.mcp.json', '--allowedTools', 'mcp__video-editor', '--output-format', 'text'], {
      cwd: root,
      detached: true,
      stdio: ['pipe', log, log],
      shell: process.platform === 'win32',
    });
    child.on('error', () => {});
    child.stdin?.end(full);
    child.unref();
    return NextResponse.json({ started: true, prompt, pending });
  } catch (e) {
    return NextResponse.json({ started: false, prompt, reason: e instanceof Error ? e.message : String(e) }, { status: 200 });
  }
}
