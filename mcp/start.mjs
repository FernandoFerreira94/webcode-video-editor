/**
 * Entrada do servidor MCP para qualquer cliente (Claude, Muse, Cursor), aberto de qualquer pasta.
 * Entra na raiz do projeto antes de ligar o tsx, que procura o tsconfig na pasta atual.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
await import('tsx');
await import('./server.ts');
