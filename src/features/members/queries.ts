import 'server-only';
import type { Role } from '@/lib/constants';
import { pageRange } from '@/lib/pagination';
import { createClient } from '@/lib/supabase/server';

export type MemberListItem = { id: string; fullName: string; email: string; area: string; role: Role };

/** Una página de personas de la empresa, por nombre. La RLS solo le muestra la empresa completa al admin. */
export async function listMembers(page: number) {
  const supabase = await createClient();
  const { data, count, error } = await supabase
    .from('members')
    .select('id, full_name, email, area, role', { count: 'exact' })
    .order('full_name')
    .order('id') // Desempate estable: la misma fila no aparece en dos páginas.
    .range(...pageRange(page));

  if (error) throw new Error('No se pudieron cargar los usuarios', { cause: error });

  const members: MemberListItem[] = data.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    area: row.area,
    role: row.role,
  }));
  return { members, total: count ?? 0 };
}
