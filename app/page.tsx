import { Gallery } from '../components/home/Gallery';
import { listGallery } from '../lib/server/gallery';

export const dynamic = 'force-dynamic';

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function Home({ searchParams }: { searchParams: Search }) {
  const { busca, etapa } = await searchParams;
  return <Gallery videos={await listGallery()} query={String(busca ?? '')} filter={String(etapa ?? '')} />;
}
