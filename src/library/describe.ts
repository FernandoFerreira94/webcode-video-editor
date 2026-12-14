import type { z } from 'zod';

/**
 * Lê um schema zod e descreve seus campos (tipo, opções, padrão, descrição).
 * Usado pelo painel de propriedades do editor e pelo catálogo que o MCP entrega ao Claude.
 */
export type Field = {
  key: string;
  kind: 'string' | 'number' | 'boolean' | 'enum' | 'json';
  options?: string[];
  description?: string;
  defaultValue?: unknown;
  /** Só em listas: os campos de cada item, ou 'text' quando cada item é um texto simples. */
  item?: Field[] | 'text';
};

const unwrap = (s: z.ZodTypeAny): { inner: z.ZodTypeAny; description?: string; defaultValue?: unknown } => {
  let cur: any = s;
  let description: string | undefined = s.description;
  let defaultValue: unknown;
  while (cur?._def && ['ZodDefault', 'ZodOptional', 'ZodNullable'].includes(cur._def.typeName)) {
    if (cur._def.typeName === 'ZodDefault') defaultValue = cur._def.defaultValue();
    cur = cur._def.innerType;
    description = description ?? cur.description;
  }
  return { inner: cur, description, defaultValue };
};

export const fieldsOf = (schema: z.ZodTypeAny): Field[] => {
  const { inner } = unwrap(schema);
  const shape = (inner as any)?._def?.typeName === 'ZodObject' ? (inner as any).shape : {};
  return Object.entries(shape).map(([key, s]) => {
    const { inner: f, description, defaultValue } = unwrap(s as z.ZodTypeAny);
    const t = (f as any)._def.typeName as string;
    const element = t === 'ZodArray' ? (f as any)._def.type : undefined;
    const item = element?._def.typeName === 'ZodString' ? ('text' as const) : element?._def.typeName === 'ZodObject' ? fieldsOf(element) : undefined;
    const kind: Field['kind'] =
      t === 'ZodString' ? 'string' : t === 'ZodNumber' ? 'number' : t === 'ZodBoolean' ? 'boolean' : t === 'ZodEnum' ? 'enum' : 'json';
    return { key, kind, options: t === 'ZodEnum' ? (f as any)._def.values : undefined, description, defaultValue, item };
  });
};

