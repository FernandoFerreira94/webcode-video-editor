#!/usr/bin/env node
/**
 * Renderiza um projeto.
 * Uso: npm run render -- projects/meu-reel/project.json [out/meu-reel.mp4]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [projectPath, outArg] = process.argv.slice(2);
if (!projectPath || !fs.existsSync(projectPath)) {
  console.error('Uso: npm run render -- projects/meu-reel/project.json [saida.mp4]');
  process.exit(1);
}
const project = JSON.parse(fs.readFileSync(projectPath, 'utf8'));
const name = path.basename(path.dirname(projectPath));
const out = outArg ?? path.join('out', `${name}.mp4`);
fs.mkdirSync(path.dirname(out), { recursive: true });

const propsFile = path.join(path.dirname(projectPath), '.render-props.json');
fs.writeFileSync(propsFile, JSON.stringify({ project }));

// Chama o Remotion direto pelo Node: pelo shell do Windows, caminho com espaço seria cortado.
const cli = path.join('node_modules', '@remotion', 'cli', 'remotion-cli.js');
const r = spawnSync(process.execPath, [cli, 'render', 'src/index.ts', 'Reel', out, `--props=${propsFile}`], {
  stdio: 'inherit',
});
fs.rmSync(propsFile, { force: true });
process.exit(r.status ?? 1);
