/** Monta o ensaio do clone (grátis). Recebe { name, title, order } em JSON pela entrada padrão; chamado pela rota api/clone/ensaio. */
import fs from 'node:fs';
import { buildRehearsal } from '../src/clone/pipeline';
import { orderSchema } from '../src/clone/store';

try {
  const { name, title, order } = JSON.parse(fs.readFileSync(0, 'utf8'));
  await buildRehearsal(process.cwd(), name, orderSchema.parse(order), title);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
