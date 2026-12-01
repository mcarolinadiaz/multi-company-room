'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ROUTES } from '@/lib/constants';
import { formError, getText, type FormState } from '@/lib/form';
import { LOGIN_FIELDS } from './constants';

const MESSAGES = {
  missingCredentials: 'El correo y la contraseña son obligatorios.',
  invalidCredentials: 'Correo o contraseña incorrectos.',
  noCompany: 'La cuenta no está asociada a ninguna empresa.',
} as const;

export async function signIn(_state: FormState, formData: FormData): Promise<FormState> {
  const email = getText(formData, LOGIN_FIELDS.email).toLowerCase();
  const password = getText(formData, LOGIN_FIELDS.password);
  // Devuelve el correo para que siga escrito; la contraseña nunca vuelve al navegador.
  const fail = (message: string) => formError(message, formData, [LOGIN_FIELDS.password]);
  if (!email || !password) return fail(MESSAGES.missingCredentials);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Mismo mensaje para correo inexistente y contraseña mal: no revela qué cuentas existen.
  if (error) return fail(MESSAGES.invalidCredentials);

  // Una cuenta de Auth sin persona no ve nada por RLS; se la saca para no dejarla en una app vacía.
  const { data: member } = await supabase.from('members').select('id').eq('user_id', data.user.id).maybeSingle();
  if (!member) {
    await supabase.auth.signOut();
    return fail(MESSAGES.noCompany);
  }

  redirect(ROUTES.bookings);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(ROUTES.login);
}
