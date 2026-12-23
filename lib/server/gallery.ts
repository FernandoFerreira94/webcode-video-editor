import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { galleryItem, isModel, when, type GalleryItem } from '../../src/project/gallery';
import { exportPath } from '../../src/project/jobs';
import type { Project } from '../../src/project/schema';
import { mapCuts, outputDuration } from '../../src/project/time';
import { listProjects, readProject } from './projects';

const run = promisify(execFile);
const root = process.cwd();
const mtimeOf = (file: string) => fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? null;

export type GalleryVideo = GalleryItem & { when: string; cover: string | null };

type CoverSource = { file: string; start: number; end: number; mtime: number };

/** De onde sai a capa: o MP4 exportado (já com as animações) se estiver em dia, senão o bruto. */
const coverSource = (name: string, project: Project, updatedAt: number): CoverSource | null => {
  const exported = exportPath(root, name);
  const exportedAt = mtimeOf(exported);
  const fromExport = exportedAt === null ? null : { file: exported, start: 0, end: outputDuration(project), mtime: exportedAt };
  if (fromExport && fromExport.mtime >= updatedAt) return fromExport;
  if (project.source) {
    const file = path.join(root, 'public', project.source.src);
    const mtime = mtimeOf(file);
    const longest = mapCuts(project).reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
    if (mtime !== null) return { file, start: longest.start, end: longest.end, mtime };
  }
  return fromExport;
};

/** Modelo já vem com a capa pronta no repositório: não tem vídeo bruto e quase nunca é exportado. */
const modelCover = (name: string) => {
  const mtime = isModel(name) ? mtimeOf(path.join(root, 'public', 'modelos', `${name}.jpg`)) : null;
  return mtime === null ? null : `/modelos/${name}.jpg?v=${Math.round(mtime)}`;
};

export const listGallery = async (): Promise<GalleryVideo[]> => {
  const videos = await Promise.all(
    (await listProjects()).map(async ({ name }) => {
      // Projeto apagado ou gravado pela metade entre a lista e a leitura: fica fora, sem derrubar a tela.
      const found = await readProject(name).catch(() => null);
      if (!found) return null;
      const { project, mtime } = found;
      const source = coverSource(name, project, mtime);
      return {
        ...galleryItem(name, project, mtime, mtimeOf(exportPath(root, name))),
        when: when(mtime),
        cover: modelCover(name) ?? (source && `/api/projects/${name}/cover?v=${Math.round(source.mtime)}`),
      };
    }),
  );
  return videos.filter((v) => v !== null);
};

const making = new Map<string, Promise<void>>();

/** Caminho da capa em out/covers, gerada na primeira vez e refeita quando o vídeo de origem muda. */
export const coverFile = async (name: string): Promise<string | null> => {
  const { project, mtime } = await readProject(name);
  const source = coverSource(name, project, mtime);
  if (!source) return null;
  const dir = path.join(root, 'out', 'covers');
  const file = path.join(dir, `${name}-${Math.round(source.mtime)}.jpg`);
  if (fs.existsSync(file)) return file;

  const make = async () => {
    fs.mkdirSync(dir, { recursive: true });
    // Cinco momentos do vídeo; fica o JPEG mais pesado, que é o quadro com mais conteúdo (evita tela quase vazia).
    const shots = await Promise.all(
      [0.2, 0.35, 0.5, 0.65, 0.8].map(async (p) => {
        const at = (source.start + (source.end - source.start) * p).toFixed(2);
        const args = ['-v', 'error', '-ss', at, '-i', source.file, '-vf', 'thumbnail=15,scale=540:-2', '-frames:v', '1', '-q:v', '4', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'];
        return (await run('ffmpeg', args, { encoding: 'buffer', maxBuffer: 8 * 1024 ** 2, windowsHide: true })).stdout;
      }),
    );
    const best = shots.reduce((x, y) => (y.length > x.length ? y : x));
    if (!best.length) throw new Error('Não consegui tirar a capa do vídeo');
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, best);
    fs.renameSync(tmp, file);
  };
  if (!making.has(file)) making.set(file, make().finally(() => making.delete(file)));
  await making.get(file);
  return file;
};
