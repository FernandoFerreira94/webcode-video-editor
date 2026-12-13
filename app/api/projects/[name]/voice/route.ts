import { NextResponse } from 'next/server';
import { projectSchema } from '../../../../../src/project/schema';
import { processVoiceLocal, voiceSignature } from '../../../../../src/audio/voice';
import { changeVoiceAI } from '../../../../../src/audio/elevenlabs';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Gera o áudio da voz a partir da configuração enviada pelo editor e devolve o caminho.
 * Não grava o project.json: o editor aplica o resultado no estado e o salvamento automático persiste.
 * mode "local" = ffmpeg (grátis); mode "ai" = ElevenLabs (gasta créditos, só ao clicar).
 */
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await params;
    if (!/^[\w-]{1,80}$/.test(name)) throw new Error('Nome de projeto inválido');
    const body = (await req.json()) as { mode: 'local' | 'ai'; project: unknown };
    const project = projectSchema.parse(body.project);
    const root = process.cwd();
    if (body.mode === 'ai') {
      const processedSrc = await changeVoiceAI(root, name, project);
      return NextResponse.json({ processedSrc, processedFrom: `ia:${project.voice.aiVoiceId}` });
    }
    const processedSrc = processVoiceLocal(root, name, project);
    return NextResponse.json({ processedSrc, processedFrom: processedSrc ? voiceSignature(project.voice) : undefined });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
