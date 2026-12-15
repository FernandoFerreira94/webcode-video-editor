import type { Metadata } from 'next';
import { CloneStudio } from '../../components/clone/CloneStudio';
import { createCloneStore } from '../../src/clone/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Clone · WebCode Vídeo' };

export default function ClonePage() {
  const clones = createCloneStore(process.cwd());
  const profiles = clones.listProfiles().map(({ id, name, photo, avatarId, voiceId }) => ({ id, name, photo, ready: Boolean(avatarId && voiceId) }));
  return <CloneStudio profiles={profiles} prices={clones.prices()} />;
}
