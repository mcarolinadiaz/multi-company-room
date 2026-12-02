import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type Room = { id: string; name: string; capacity: number; createdAt: Date };

/**
 * Salas de la empresa de la sesión (la RLS filtra por empresa), por nombre. Las usan la grilla de salas
 * y los formularios de reserva. Son pocas por empresa: sin paginación.
 */
export async function listRooms(): Promise<Room[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('rooms').select('id, name, capacity, created_at').order('name');
  if (error) throw new Error('No se pudieron cargar las salas', { cause: error });
  return data.map(({ created_at, ...room }) => ({ ...room, createdAt: new Date(created_at) }));
}
