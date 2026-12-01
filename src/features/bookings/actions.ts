'use server';

import { refresh } from 'next/cache';
import { requireMember } from '@/lib/auth';
import { toUserMessage } from '@/lib/errors';
import { formError, type FormState } from '@/lib/form';
import { createClient } from '@/lib/supabase/server';
import { bookingSchema } from './schema';

const MESSAGES = {
  created: 'Reserva creada.',
} as const;

export async function createBooking(_state: FormState, formData: FormData): Promise<FormState> {
  const member = await requireMember();
  const parsed = bookingSchema(member.timeZone, new Date()).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return formError(parsed.error.issues[0].message, formData);

  const { roomId, startsAt, endsAt } = parsed.data;
  const supabase = await createClient();
  // company_id y member_id los completa la base con la sesión: el navegador nunca los envía.
  // No se consulta antes si la sala está libre: si se solapa, la restricción EXCLUDE la rechaza (23P01),
  // aunque lleguen dos pedidos al mismo tiempo.
  const { error } = await supabase
    .from('bookings')
    .insert({ room_id: roomId, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString() });
  if (error) return formError(toUserMessage(error), formData);

  // Vuelve a mostrar la página con la reserva nueva en la grilla.
  refresh();
  return { success: MESSAGES.created };
}
