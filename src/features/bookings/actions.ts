'use server';

import { refresh } from 'next/cache';
import { requireMember } from '@/lib/auth';
import { toUserMessage } from '@/lib/errors';
import { formError, type FormState } from '@/lib/form';
import { createClient } from '@/lib/supabase/server';
import type { TablesUpdate } from '@/lib/supabase/database.types';
import { BOOKING_STATUS } from './constants';
import { bookingSchema } from './schema';

const MESSAGES = {
  created: 'Reserva creada.',
  updated: 'Reserva modificada.',
  cancelled: 'Reserva cancelada.',
  notEditable: 'La reserva ya no se puede modificar.',
} as const;

// No se consulta antes si la sala está libre: si se solapa, la restricción EXCLUDE la rechaza (23P01),
// aunque lleguen dos pedidos al mismo tiempo.

export async function createBooking(_state: FormState, formData: FormData): Promise<FormState> {
  const member = await requireMember();
  const parsed = bookingSchema(member.timeZone, new Date(), 'create').safeParse(Object.fromEntries(formData));
  if (!parsed.success) return formError(parsed.error.issues[0].message, formData);

  const { roomId, startsAt, endsAt } = parsed.data;
  const supabase = await createClient();
  // company_id y member_id los completa la base con la sesión: el navegador nunca los envía.
  const { error } = await supabase
    .from('bookings')
    .insert({ room_id: roomId, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString() });
  if (error) return formError(toUserMessage(error), formData);

  // Vuelve a mostrar la página con la reserva nueva en la grilla.
  refresh();
  return { success: MESSAGES.created };
}

/** El id llega con .bind(null, id) desde el formulario del modal. */
export async function updateBooking(bookingId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const member = await requireMember();
  const parsed = bookingSchema(member.timeZone, new Date(), 'update').safeParse(Object.fromEntries(formData));
  if (!parsed.success) return formError(parsed.error.issues[0].message, formData);

  const { roomId, startsAt, endsAt } = parsed.data;
  const error = await updateActiveBooking(bookingId, {
    room_id: roomId,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
  });
  return error ? formError(error, formData) : { success: MESSAGES.updated };
}

/** Cancelar no borra: cambia el estado y la base guarda la fecha de cancelación. */
export async function cancelBooking(bookingId: string): Promise<FormState> {
  await requireMember();
  const error = await updateActiveBooking(bookingId, { status: BOOKING_STATUS.cancelled });
  return error ? { error } : { success: MESSAGES.cancelled };
}

/**
 * Cambia una reserva activa que todavía no terminó; devuelve el mensaje de error, si lo hubo.
 * Quién puede cambiarla lo decide la RLS (el admin, las de su empresa; el colaborador, las suyas).
 * Si no se actualizó ninguna fila (finalizada, ya cancelada, de otra persona o inexistente), avisa.
 */
async function updateActiveBooking(bookingId: string, changes: TablesUpdate<'bookings'>): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('bookings')
    .update(changes)
    .eq('id', bookingId)
    .eq('status', BOOKING_STATUS.active)
    .gt('ends_at', new Date().toISOString())
    .select('id');

  if (error) return toUserMessage(error);
  if (data.length === 0) return MESSAGES.notEditable;
  refresh();
  return null;
}
