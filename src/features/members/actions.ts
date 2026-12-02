'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { toUserMessage } from '@/lib/errors';
import type { FormState } from '@/lib/form';
import { createClient } from '@/lib/supabase/server';
import { parseMembersCsv } from './csv';
import { IMPORT_FILE_FIELD } from './constants';

/** Resultado de la carga: además del mensaje, la lista de errores por fila. */
export type ImportState = FormState & { rowErrors?: string[] };

// Respuesta de import_members: {ok:true, inserted} o {ok:false, errors:[{row, message}]}.
const importResultSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), inserted: z.number() }),
  z.object({
    ok: z.literal(false),
    errors: z.array(z.object({ row: z.number().nullable(), message: z.string() })),
  }),
]);

/** Carga atómica. Si una fila tiene errores, la base no guarda ninguna y devuelve todos los errores. */
export async function importMembers(_state: ImportState, formData: FormData): Promise<ImportState> {
  await requireAdmin();
  const file = formData.get(IMPORT_FILE_FIELD);
  if (!(file instanceof File) || file.size === 0) return { error: 'No se seleccionó ningún archivo.' };

  const parsed = parseMembersCsv(await file.text());
  if ('error' in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('import_members', { p_rows: parsed.rows });
  if (error) return { error: toUserMessage(error) };

  const result = importResultSchema.parse(data);
  if (!result.ok) {
    const count = result.errors.length;
    return {
      error: `No se guardó ninguna fila: ${count} ${count === 1 ? 'error' : 'errores'}.`,
      // La base numera desde la primera fila de datos; en la planilla, la fila 1 son los encabezados.
      rowErrors: result.errors.map(({ row, message }) =>
        row === null ? `${message}.` : `Fila ${row + 1} - ${message}.`,
      ),
    };
  }

  refresh();
  const { inserted } = result;
  return { success: inserted === 1 ? 'Se cargó 1 usuario.' : `Se cargaron ${inserted} usuarios.` };
}
