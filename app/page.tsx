import Link from 'next/link';
import { listProjects } from '../lib/server/projects';

export const dynamic = 'force-dynamic';

const fmt = (s: number | null) => (s === null ? 'sem vídeo' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);

export default async function Home() {
  const projects = await listProjects();
  return (
    <main className="home">
      <header>
        <h1>
          WebCode <span>Video Editor</span>
        </h1>
        <p>
          Crie um projeto com <code>npm run prepare-video -- bruto.mp4 --name meu-reel</code> e ele aparece aqui.
        </p>
      </header>
      <ul className="project-list">
        {projects.map((p) => (
          <li key={p.name}>
            <Link href={`/editor/${p.name}`}>
              <strong>{p.title}</strong>
              <span>
                {p.name} · {fmt(p.duration)} · editado {new Date(p.updatedAt).toLocaleString('pt-BR')}
              </span>
            </Link>
          </li>
        ))}
        {projects.length === 0 ? <li className="empty">Nenhum projeto em projects/ ainda.</li> : null}
      </ul>
    </main>
  );
}
