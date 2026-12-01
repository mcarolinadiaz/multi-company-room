import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { BOOKINGS_PAGE_SIZE, type BookingStatus } from './constants';

export type BookingListItem = {
  id: string;
  roomId: string;
  roomName: string;
  memberName: string;
  startsAt: Date;
  endsAt: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
};

const LIST_COLUMNS =
  'id, room_id, starts_at, ends_at, status, cancelled_at, room:rooms(name), member:members(full_name)';

/**
 * Una página de reservas, de la más nueva a la más vieja. No filtra por empresa ni por usuario:
 * la RLS devuelve todas las de la empresa al admin y solo las propias al colaborador.
 * La base pagina (LIMIT/OFFSET) y cuenta el total.
 */
export async function listBookings(page: number) {
  const supabase = await createClient();
  const from = (page - 1) * BOOKINGS_PAGE_SIZE;

  const { data, count, error } = await supabase
    .from('bookings')
    .select(LIST_COLUMNS, { count: 'exact' })
    .order('starts_at', { ascending: false })
    .order('id') // Desempate estable: la misma fila no aparece en dos páginas.
    .range(from, from + BOOKINGS_PAGE_SIZE - 1);

  if (error) throw new Error('No se pudieron cargar las reservas', { cause: error });

  const bookings: BookingListItem[] = data.map((row) => ({
    id: row.id,
    roomId: row.room_id,
    roomName: row.room.name,
    memberName: row.member.full_name,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    status: row.status,
    cancelledAt: row.cancelled_at ? new Date(row.cancelled_at) : null,
  }));

  return { bookings, total: count ?? 0 };
}
