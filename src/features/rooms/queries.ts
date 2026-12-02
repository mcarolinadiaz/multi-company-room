import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type RoomOption = { id: string; name: string; capacity: number };

/** Salas de la empresa de la sesión (la RLS filtra por empresa), por nombre. */
export async function listRooms(): Promise<RoomOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('rooms').select('id, name, capacity').order('name');
  if (error) throw new Error('No se pudieron cargar las salas', { cause: error });
  return data;
}

export type RoomListItem = RoomOption & { createdAt: Date };

/** Salas para la grilla del admin, con la fecha de creación. Son pocas por empresa: sin paginación. */
export async function listRoomsWithDates(): Promise<RoomListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('rooms').select('id, name, capacity, created_at').order('name');
  if (error) throw new Error('No se pudieron cargar las salas', { cause: error });
  return data.map(({ created_at, ...room }) => ({ ...room, createdAt: new Date(created_at) }));
}
