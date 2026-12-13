import { notFound } from 'next/navigation';
import { ProjectError, readProject } from '../../../lib/server/projects';
import { Editor } from '../../../components/editor/Editor';

export const dynamic = 'force-dynamic';

export default async function EditorPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    const { project, mtime } = await readProject(name);
    return <Editor name={name} initialProject={project} initialMtime={mtime} />;
  } catch (e) {
    if (e instanceof ProjectError && e.status === 404) notFound();
    throw e;
  }
}
