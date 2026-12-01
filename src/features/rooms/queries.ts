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
