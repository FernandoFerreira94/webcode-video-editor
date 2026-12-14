import Link from 'next/link';
import { NewVideo } from '../components/home/NewVideo';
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
        <p>Envie a gravação: as pausas são cortadas e a fala é transcrita aqui no PC.</p>
      </header>
      <NewVideo />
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
        {projects.length === 0 ? <li className="empty">Nenhum vídeo ainda. Envie o primeiro acima.</li> : null}
      </ul>
    </main>
  );
}
