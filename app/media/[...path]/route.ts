import path from 'node:path';
import { serveFile } from '../../../lib/server/serve-file';

export const dynamic = 'force-dynamic';

/** O "next start" só conhece os arquivos que já estavam em public/ no build; vídeo novo é servido por aqui. */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const base = path.join(process.cwd(), 'public', 'media');
  const file = path.resolve(base, ...(await params).path);
  if (!file.startsWith(base + path.sep)) return new Response('Não encontrado', { status: 404 });
  return serveFile(req, file);
}
