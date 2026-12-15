import { coverFile } from '../../../../../lib/server/gallery';
import { fail } from '../../../../../lib/server/http';
import { serveFile } from '../../../../../lib/server/serve-file';

export const dynamic = 'force-dynamic';

/** Capa do vídeo na primeira tela. O endereço leva ?v=<versão>, então o navegador pode guardar. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    const file = await coverFile((await params).name);
    if (!file) return new Response('Sem capa', { status: 404 });
    const res = serveFile(req, file);
    if (res.ok) res.headers.set('cache-control', 'private, max-age=31536000, immutable');
    return res;
  } catch (e) {
    return fail(e);
  }
}
