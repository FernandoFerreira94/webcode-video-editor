import fs from 'node:fs/promises';

/** Copia de `from` para `to` só o que é novo ou mudou (tamanho diferente ou origem mais recente). */
export const syncDir = (from: string, to: string): Promise<void> =>
  fs.cp(from, to, {
    recursive: true,
    filter: async (src, dest) => {
      const s = await fs.stat(src);
      if (s.isDirectory()) return true;
      const d = await fs.stat(dest).catch(() => null);
      return !d || d.size !== s.size || s.mtimeMs > d.mtimeMs;
    },
  });
