#!/usr/bin/env node
/**
 * Abre o editor como aplicativo: liga o servidor (se estiver desligado) e abre uma janela própria.
 * Usado pelo atalho da área de trabalho.  --reiniciar: desliga o servidor e sobe a versão atual do código.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const PORT = 3333;
const URL = `http://localhost:${PORT}`;
const NEXT = path.join('node_modules', 'next', 'dist', 'bin', 'next');
const PID_FILE = path.join('.next', 'editor.pid');

const isUp = () => fetch(`${URL}/manifest.webmanifest`).then((r) => r.ok, () => false);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const newest = (p) => {
  const s = fs.statSync(p, { throwIfNoEntry: false });
  if (!s) return 0;
  return s.isDirectory() ? Math.max(0, ...fs.readdirSync(p).map((f) => newest(path.join(p, f)))) : s.mtimeMs;
};
const needsBuild = () => {
  const built = fs.statSync(path.join('.next', 'BUILD_ID'), { throwIfNoEntry: false })?.mtimeMs ?? 0;
  return ['app', 'components', 'lib', 'src', 'package.json', 'next.config.mjs'].some((p) => newest(p) > built);
};

if (process.argv.includes('--reiniciar') && fs.existsSync(PID_FILE)) {
  try {
    process.kill(Number(fs.readFileSync(PID_FILE, 'utf8')));
    await wait(800);
  } catch {
    // já estava desligado
  }
}

if (!(await isUp())) {
  if (needsBuild()) {
    console.log('Preparando o editor (leva cerca de 1 minuto quando o código mudou)...');
    const r = spawnSync(process.execPath, [NEXT, 'build'], { stdio: 'inherit' });
    if (r.status !== 0) process.exit(1);
  }
  const log = fs.openSync(path.join('.next', 'editor.log'), 'a');
  // 127.0.0.1: o editor não tem login, então só este PC alcança (celular entra pelo Tailscale, ver docs/CELULAR.md).
  const server = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    detached: true,
    stdio: ['ignore', log, log],
    windowsHide: true,
  });
  server.unref();
  fs.writeFileSync(PID_FILE, String(server.pid));
  for (let i = 0; i < 60 && !(await isUp()); i++) await wait(500);
  if (!(await isUp())) {
    console.error('O editor não subiu. Veja .next/editor.log');
    process.exit(1);
  }
}

if (!process.argv.includes('--sem-janela')) {
  const browser = [
    path.join(process.env.ProgramFiles ?? '', 'Google/Chrome/Application/chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
  ].find((p) => fs.existsSync(p));
  if (browser) spawn(browser, [`--app=${URL}`], { detached: true, stdio: 'ignore' }).unref();
  else console.log(`Abra ${URL}`);
}
