import { NextResponse } from 'next/server';
import { assertSameOrigin, fail } from '../../../lib/server/http';
import { createCloneStore } from '../../../src/clone/store';
import { ProjectError } from '../../../src/project/store';

export const dynamic = 'force-dynamic';

const MAX_BODY = 170 * 1024 * 1024; // foto + consentimento, 80 MB cada

const fileOf = async (form: FormData, key: string) => {
  const f = form.get(key);
  return f instanceof File && f.size ? { name: f.name, data: Buffer.from(await f.arrayBuffer()), mime: f.type } : undefined;
};

/** Cadastra um clone. Sem arquivo de consentimento o cadastro é recusado. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) throw new ProjectError('Arquivos grandes demais (máx. 80 MB cada)', 413);
    const form = await req.formData();
    const text = (key: string) => String(form.get(key) ?? '');
    const profile = await createCloneStore(process.cwd()).createProfile({
      name: text('name'),
      person: text('person'),
      avatarId: text('avatarId'),
      voiceId: text('voiceId'),
      consent: await fileOf(form, 'consent'),
      photo: await fileOf(form, 'photo'),
    });
    return NextResponse.json({ profile });
  } catch (e) {
    return fail(e);
  }
}
