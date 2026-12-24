/**
 * Servidor MCP do WebCode Video Editor.
 * Dá ao Claude acesso direto aos projetos: ler, ver a transcrição, consultar a biblioteca,
 * editar o motion, aplicar as notas enviadas pelo editor e ver um quadro renderizado.
 *
 * Roda via stdio:  node mcp/start.mjs   (já configurado em .mcp.json; outros clientes em docs/MCP.md)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createProjectStore } from '../src/project/store';
import { mapCuts, outputDuration, outputWords } from '../src/project/time';
import type { Project } from '../src/project/schema';
import { overlays } from '../src/library/registry';
import { transitions } from '../src/library/transitions';
import { cameraMoves } from '../src/library/camera';
import { fieldsOf } from '../src/library/describe';
import { presets } from '../src/library/core/tokens';
import { reviewState } from '../src/project/review';
import { autoSfx } from '../src/project/auto-sfx';
import { musicSrc, musicStyles, startingMusic } from '../src/library/music';
import { processVoiceLocal, voiceSignature } from '../src/audio/voice';
import { importFromUrl, listMedia } from '../src/project/media';
import { syncDir } from '../src/project/sync-dir';
import { exportPath, readJob, startCutout, startExport, startPrepare } from '../src/project/jobs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const store = createProjectStore(ROOT);

const server = new McpServer({ name: 'webcode-video-editor', version: '0.3.0' });

const text = (data: unknown) => ({
  content: [{ type: 'text' as const, text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
});
const fail = (e: unknown) => ({
  isError: true,
  content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }],
});
const wrap =
  <A,>(fn: (args: A) => Promise<ReturnType<typeof text> | Awaited<ReturnType<typeof renderFrame>>>) =>
  async (args: A) => {
    try {
      return await fn(args);
    } catch (e) {
      return fail(e);
    }
  };

const TRACKS = ['overlays', 'transitions', 'camera', 'sfx'] as const;
type TrackKey = (typeof TRACKS)[number];

// ---------- leitura ----------

server.registerTool(
  'list_projects',
  { title: 'Listar projetos', description: 'Lista os projetos de vídeo, com duração e quantas notas enviadas esperam correção.', inputSchema: {} },
  wrap(async () => text(await store.list())),
);

server.registerTool(
  'get_project',
  {
    title: 'Ler projeto',
    description:
      'Devolve o project.json completo. Tempos de overlays/transitions/camera/sfx/notes estão em segundos do vídeo FINAL; cuts e words em segundos do bruto. Use get_transcript para ler a fala já no tempo final.',
    inputSchema: { name: z.string(), includeWords: z.boolean().default(false).describe('Incluir a lista bruta de palavras (pode ser longa)') },
  },
  wrap(async ({ name, includeWords }: { name: string; includeWords?: boolean }) => {
    const { project } = await store.read(name);
    const out: Partial<Project> & { outputDuration: number } = { ...project, outputDuration: outputDuration(project) };
    if (!includeWords) out.words = [];
    return text(out);
  }),
);

server.registerTool(
  'get_transcript',
  {
    title: 'Ler transcrição',
    description:
      'Fala do vídeo no tempo FINAL (já sem as pausas cortadas), em frases com início e fim. Use para decidir em que momento entra cada elemento de motion.',
    inputSchema: { name: z.string() },
  },
  wrap(async ({ name }: { name: string }) => {
    const { project } = await store.read(name);
    const words = outputWords(project);
    const sentences: { start: number; end: number; text: string }[] = [];
    let cur: typeof words = [];
    words.forEach((w, i) => {
      cur.push(w);
      const next = words[i + 1];
      if (!next || /[.!?]$/.test(w.text) || next.start - w.end > 0.6) {
        sentences.push({ start: cur[0].start, end: cur[cur.length - 1].end, text: cur.map((x) => x.text).join(' ') });
        cur = [];
      }
    });
    const r = (n: number) => Math.round(n * 100) / 100;
    return text({
      outputDuration: r(outputDuration(project)),
      segments: mapCuts(project).map((c) => ({ outStart: r(c.outStart), outEnd: r(c.outEnd) })),
      sentences: sentences.map((s) => ({ start: r(s.start), end: r(s.end), text: s.text })),
    });
  }),
);

server.registerTool(
  'get_library',
  {
    title: 'Biblioteca de motion',
    description:
      'Catálogo de tudo que pode entrar no vídeo: elementos (overlays), transições, movimentos de câmera e presets de estilo, com quando usar, campos aceitos e exemplo.',
    inputSchema: {},
  },
  wrap(async () =>
    text({
      overlays: Object.fromEntries(
        Object.entries(overlays).map(([k, d]) => [
          k,
          { category: d.category, whenToUse: d.description, defaultDuration: d.defaultDuration, props: fieldsOf(d.schema), example: d.example },
        ]),
      ),
      transitions: Object.fromEntries(
        Object.entries(transitions).map(([k, d]) => [k, { whenToUse: d.description, props: fieldsOf(d.schema) }]),
      ),
      camera: Object.fromEntries(
        Object.entries(cameraMoves).map(([k, d]) => [k, { whenToUse: d.description, props: fieldsOf(d.schema) }]),
      ),
      stylePresets: Object.keys(presets),
    }),
  ),
);

server.registerTool(
  'list_notes',
  {
    title: 'Listar notas',
    description:
      'Notas de correção do Fernando. Por padrão só as "sent" (enviadas em lote e esperando você). Cada nota tem momento (start/end), elemento ligado (elementId) e ponto da tela (point x/y de 0 a 1).',
    inputSchema: {
      name: z.string(),
      status: z.enum(['draft', 'sent', 'applied', 'rejected', 'approved', 'all']).default('sent'),
    },
  },
  wrap(async ({ name, status }: { name: string; status?: string }) => {
    const { project } = await store.read(name);
    const notes = project.notes.filter((n) => (status ?? 'sent') === 'all' || n.status === (status ?? 'sent'));
    const elements = Object.fromEntries(
      TRACKS.flatMap((t) => (project[t] as { id: string }[]).map((i) => [i.id, { track: t, ...i }])),
    );
    return text(notes.map((n) => ({ ...n, element: n.elementId ? elements[n.elementId] ?? null : null })));
  }),
);

server.registerTool(
  'review_status',
  {
    title: 'Situação da revisão',
    description:
      'Diz se o Fernando aprovou o vídeo: pendente (há nota sem resposta), conferir (você respondeu e falta ele ver), pronto (nada em aberto), aprovado (a versão atual) ou mudou (o vídeo mudou depois da aprovação). Consulte antes de export_video. Só ele aprova, no editor.',
    inputSchema: { name: z.string() },
  },
  wrap(async ({ name }: { name: string }) => {
    const { project } = await store.read(name);
    return text({ state: reviewState(project), approvedAt: project.review?.approvedAt ?? null });
  }),
);

// ---------- escrita ----------

const operationSchema = z.object({
  op: z.enum(['add', 'update', 'remove']),
  track: z.enum(TRACKS),
  id: z.string().describe('Id do item. Em "add", use um id novo e legível (ex: o-counter-2).'),
  item: z.record(z.string(), z.any()).optional().describe('add: item completo (type, start/end ou at, props...)'),
  patch: z.record(z.string(), z.any()).optional().describe('update: campos a mudar. "props" é mesclado com as props atuais. Em overlays, "place" {x, y, scale} muda lugar e tamanho: x e y são deslocamentos em fração da tela, scale 1 = original.'),
});

server.registerTool(
  'edit_project',
  {
    title: 'Editar projeto',
    description:
      'Aplica operações no projeto de uma vez (adicionar, alterar, remover itens das faixas overlays/transitions/camera/sfx) e opcionalmente muda captions, style, meta ou music (null tira a música; estilos em list_music). Valida tudo antes de gravar; se algo for inválido, nada é gravado. O editor aberto recarrega sozinho.',
    inputSchema: {
      name: z.string(),
      operations: z.array(operationSchema).default([]),
      captions: z.record(z.string(), z.any()).optional(),
      style: z.record(z.string(), z.any()).optional(),
      meta: z.record(z.string(), z.any()).optional(),
      music: z.object({ src: z.string(), volume: z.number().min(0).max(1).optional(), duck: z.boolean().optional() }).nullable().optional(),
    },
  },
  wrap(
    async (args: {
      name: string;
      operations?: z.infer<typeof operationSchema>[];
      captions?: Record<string, unknown>;
      style?: Record<string, unknown>;
      meta?: Record<string, unknown>;
      music?: { src: string; volume?: number; duck?: boolean } | null;
    }) => {
      const { project } = await store.read(args.name);
      const next = structuredClone(project) as Project & Record<TrackKey, any[]>;
      const log: string[] = [];
      for (const o of args.operations ?? []) {
        const list = next[o.track] as { id: string; props?: Record<string, unknown> }[];
        const idx = list.findIndex((i) => i.id === o.id);
        if (o.op === 'add') {
          if (idx >= 0) throw new Error(`Já existe um item com id "${o.id}" em ${o.track}`);
          if (!o.item) throw new Error(`"add" de ${o.id} precisa de item`);
          if (o.track === 'overlays' && !overlays[o.item.type]) throw new Error(`Overlay "${o.item.type}" não existe na biblioteca`);
          if (o.track === 'transitions' && !transitions[o.item.type]) throw new Error(`Transição "${o.item.type}" não existe`);
          if (o.track === 'camera' && !cameraMoves[o.item.type]) throw new Error(`Câmera "${o.item.type}" não existe`);
          list.push({ ...o.item, id: o.id });
          log.push(`+ ${o.track}/${o.id}`);
        } else if (idx < 0) {
          throw new Error(`Item "${o.id}" não encontrado em ${o.track}`);
        } else if (o.op === 'remove') {
          list.splice(idx, 1);
          log.push(`- ${o.track}/${o.id}`);
        } else {
          const cur = list[idx];
          const { props, ...rest } = o.patch ?? {};
          list[idx] = { ...cur, ...rest, ...(props ? { props: { ...(cur.props ?? {}), ...(props as object) } } : {}) };
          log.push(`~ ${o.track}/${o.id}`);
        }
      }
      if (args.captions) next.captions = { ...next.captions, ...args.captions } as Project['captions'];
      if (args.style) next.style = { ...next.style, ...args.style } as Project['style'];
      if (args.meta) next.meta = { ...next.meta, ...args.meta } as Project['meta'];

      if (args.music) {
        if (!fs.existsSync(path.join(ROOT, 'public', args.music.src))) throw new Error(`Música "${args.music.src}" não existe em public/`);
        next.music = { ...startingMusic(args.music.src, next.words.length > 0), ...args.music };
      } else if (args.music === null) next.music = null;

      // valida as props de cada item contra o schema do componente
      for (const o of next.overlays) {
        const r = overlays[o.type]?.schema.safeParse(o.props);
        if (r && !r.success) throw new Error(`Props inválidas em overlays/${o.id}: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
      }
      const dur = outputDuration(next);
      for (const o of [...next.overlays, ...next.camera]) {
        if (o.end <= o.start) throw new Error(`${o.id}: end precisa ser maior que start`);
        if (o.start > dur + 0.01) throw new Error(`${o.id}: começa em ${o.start}s, depois do fim do vídeo (${dur.toFixed(2)}s)`);
      }
      await store.write(args.name, next);
      return text({ ok: true, changes: log, outputDuration: dur });
    },
  ),
);

server.registerTool(
  'replace_project',
  {
    title: 'Substituir projeto inteiro',
    description:
      'Grava o project.json inteiro (validado). Use só para gerar o motion do zero; para correções prefira edit_project. Mantém source, cuts, words e notes atuais se você não enviar esses campos.',
    inputSchema: { name: z.string(), project: z.record(z.string(), z.any()) },
  },
  wrap(async ({ name, project }: { name: string; project: Record<string, unknown> }) => {
    const { project: current } = await store.read(name);
    const merged = {
      ...project,
      source: project.source ?? current.source,
      cuts: project.cuts ?? current.cuts,
      words: project.words ?? current.words,
      notes: project.notes ?? current.notes,
      // A aprovação é do Fernando: quem substitui o projeto não aprova por ele.
      review: current.review,
    };
    await store.write(name, merged);
    return text({ ok: true });
  }),
);

server.registerTool(
  'resolve_notes',
  {
    title: 'Resolver notas',
    description:
      'Marca notas como aplicadas ou recusadas, com uma frase do que foi feito (aparece para o Fernando no editor). Chame depois de editar o projeto.',
    inputSchema: {
      name: z.string(),
      resolutions: z.array(
        z.object({ id: z.string(), status: z.enum(['applied', 'rejected']), resolution: z.string().min(3) }),
      ),
    },
  },
  wrap(async ({ name, resolutions }: { name: string; resolutions: { id: string; status: 'applied' | 'rejected'; resolution: string }[] }) => {
    const { project } = await store.read(name);
    const byId = new Map(resolutions.map((r) => [r.id, r]));
    const missing = resolutions.filter((r) => !project.notes.some((n) => n.id === r.id)).map((r) => r.id);
    if (missing.length) throw new Error(`Notas não encontradas: ${missing.join(', ')}`);
    project.notes = project.notes.map((n) => {
      const r = byId.get(n.id);
      return r ? { ...n, status: r.status, resolution: r.resolution } : n;
    });
    await store.write(name, project);
    const left = project.notes.filter((n) => n.status === 'sent').length;
    return text({ ok: true, resolved: resolutions.length, stillPending: left });
  }),
);

// ---------- som, voz e mídia ----------

server.registerTool(
  'auto_sfx',
  {
    title: 'Sons automáticos',
    description:
      'Coloca o som padrão de cada elemento, transição e movimento de câmera (biblioteca própria em public/sfx). Mantém os sons colocados à mão. Rode de novo depois de mudar o motion.',
    inputSchema: { name: z.string(), volume: z.number().min(0).max(1).default(0.6) },
  },
  wrap(async ({ name, volume }: { name: string; volume?: number }) => {
    const { project } = await store.read(name);
    project.sfx = autoSfx(project, volume ?? 0.6);
    await store.write(name, project);
    return text({ ok: true, sfx: project.sfx.length });
  }),
);

server.registerTool(
  'process_voice',
  {
    title: 'Efeito e tom da voz (grátis)',
    description:
      'Aplica efeito (original, grave, agudo, radio, locutor, robo, eco) e tom em semitons na voz do bruto, com ffmpeg local. Não gasta créditos. A troca de voz por IA (ElevenLabs) fica no editor, porque gasta créditos.',
    inputSchema: {
      name: z.string(),
      preset: z.enum(['original', 'grave', 'agudo', 'radio', 'locutor', 'robo', 'eco']).optional(),
      pitch: z.number().min(-12).max(12).optional(),
    },
  },
  wrap(async ({ name, preset, pitch }: { name: string; preset?: Project['voice']['preset']; pitch?: number }) => {
    const { project } = await store.read(name);
    project.voice = { ...project.voice, ...(preset ? { preset } : {}), ...(pitch !== undefined ? { pitch } : {}) };
    const processedSrc = processVoiceLocal(ROOT, name, project);
    project.voice.processedSrc = processedSrc;
    project.voice.processedFrom = processedSrc ? voiceSignature(project.voice) : undefined;
    await store.write(name, project);
    return text({ ok: true, voice: project.voice });
  }),
);

server.registerTool(
  'list_music',
  {
    title: 'Listar músicas',
    description: 'Músicas próprias por estilo, livres para uso comercial, com ritmo (bpm), clima e quando usar. Aplique com edit_project, campo music.',
    inputSchema: {},
  },
  wrap(async () => text(musicStyles.map((m) => ({ ...m, src: musicSrc(m.name) })))),
);

server.registerTool(
  'list_media',
  {
    title: 'Listar mídia',
    description: 'Imagens, vídeos e sons disponíveis em public/media e public/sfx (use o campo src nas props, ex. imageCard.src).',
    inputSchema: {},
  },
  wrap(async () => text(await listMedia(ROOT))),
);

server.registerTool(
  'import_media',
  {
    title: 'Importar mídia de uma URL',
    description:
      'Baixa uma imagem, vídeo ou áudio de uma URL https para public/media e devolve o src. Use para trazer uma imagem que você gerou com outro conector (ex.: Kairogen) quando o Fernando pedir.',
    inputSchema: { url: z.string().url(), fileName: z.string().optional() },
  },
  wrap(async ({ url, fileName }: { url: string; fileName?: string }) => text({ src: await importFromUrl(ROOT, url, fileName) })),
);

// ---------- receber e exportar ----------

server.registerTool(
  'prepare_video',
  {
    title: 'Criar projeto de um vídeo',
    description:
      'Cria um projeto a partir de um vídeo que está neste PC: converte se preciso, corta as pausas e transcreve. Volta na hora com o nome do projeto; acompanhe com job_status até "done".',
    inputSchema: { path: z.string().describe('Caminho completo do vídeo'), name: z.string().optional().describe('Nome do projeto (padrão: nome do arquivo)') },
  },
  wrap(async ({ path: file, name }: { path: string; name?: string }) => text(startPrepare(ROOT, file, name))),
);

server.registerTool(
  'export_video',
  {
    title: 'Exportar MP4',
    description: 'Renderiza o vídeo final em MP4 neste PC. Volta na hora; acompanhe com job_status, que devolve o caminho do arquivo no fim.',
    inputSchema: { name: z.string() },
  },
  wrap(async ({ name }: { name: string }) => text(startExport(ROOT, name))),
);

server.registerTool(
  'cutout_background',
  {
    title: 'Tirar o fundo do vídeo',
    description:
      'Recorta a pessoa do vídeo do projeto neste PC, de graça (alguns minutos). Faça uma vez antes de usar um cenário com video "recorte" (padrão do scenePlace); acompanhe com job_status até "done".',
    inputSchema: { name: z.string() },
  },
  wrap(async ({ name }: { name: string }) => text(startCutout(ROOT, name))),
);

server.registerTool(
  'job_status',
  {
    title: 'Andamento',
    description: 'Andamento do preparo ou da exportação de um projeto. Espere de 15 a 30 segundos entre as consultas.',
    inputSchema: { name: z.string() },
  },
  wrap(async ({ name }: { name: string }) => {
    const job = readJob(ROOT, name);
    return text(job ? { ...job, ...(job.kind === 'export' && job.state === 'done' ? { file: exportPath(ROOT, name) } : {}) } : { state: 'none' });
  }),
);

// ---------- ver um quadro ----------

let bundlePromise: Promise<string> | null = null;
const getBundle = () => {
  bundlePromise ??= (async () => {
    const { bundle } = await import('@remotion/bundler');
    return bundle({ entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public') });
  })();
  bundlePromise.catch(() => (bundlePromise = null));
  return bundlePromise;
};

const renderFrame = async ({ name, seconds, scale }: { name: string; seconds: number; scale?: number }) => {
  const { project } = await store.read(name);
  const { selectComposition, renderStill } = await import('@remotion/renderer');
  const serveUrl = await getBundle();
  // O bundle guarda uma cópia de public/: sem isto, mídia importada depois dele daria 404.
  await syncDir(path.join(ROOT, 'public'), path.join(serveUrl, 'public'));
  const inputProps = { project };
  const composition = await selectComposition({ serveUrl, id: 'Reel', inputProps });
  const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(seconds * composition.fps)));
  const { buffer } = await renderStill({ chromiumOptions: { gl: 'angle' }, serveUrl, composition, inputProps, frame, imageFormat: 'jpeg', jpegQuality: 80, scale: scale ?? 0.4 });
  if (!buffer) throw new Error('O render não devolveu imagem');
  return {
    content: [
      { type: 'image' as const, data: buffer.toString('base64'), mimeType: 'image/jpeg' },
      { type: 'text' as const, text: `Quadro ${frame} (${(frame / composition.fps).toFixed(2)}s) de ${name}` },
    ],
  };
};

server.registerTool(
  'render_frame',
  {
    title: 'Ver um quadro',
    description:
      'Renderiza um quadro do vídeo final e devolve a imagem, para conferir o resultado depois de editar. A primeira chamada demora (prepara o bundle).',
    inputSchema: {
      name: z.string(),
      seconds: z.number().describe('Momento no vídeo final'),
      scale: z.number().min(0.1).max(1).default(0.4).describe('Escala da imagem (0.4 = 432x768)'),
    },
  },
  wrap(renderFrame),
);

await server.connect(new StdioServerTransport());
