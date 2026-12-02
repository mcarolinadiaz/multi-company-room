'use server';

import { refresh } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { toUserMessage } from '@/lib/errors';
import { formError, type FormState } from '@/lib/form';
import { createClient } from '@/lib/supabase/server';
import { roomSchema } from './schema';

export async function createRoom(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = roomSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return formError(parsed.error.issues[0].message, formData);

  const supabase = await createClient();
  // company_id lo completa la base con la sesión; la RLS solo deja crear al admin.
  const { error } = await supabase.from('rooms').insert(parsed.data);
  if (error) return formError(toUserMessage(error), formData);

  refresh();
  return { success: 'Sala creada.' };
}
