import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BOOKINGS_TITLES, ROLES, ROUTES, type Role } from '@/lib/constants';

export type CurrentMember = {
  id: string;
  fullName: string;
  role: Role;
  companyName: string;
  /** Zona horaria IANA de la empresa (p. ej. America/Guayaquil): define fechas y horarios en pantalla. */
  timeZone: string;
};

const MEMBER_COLUMNS = 'id, full_name, role, company:companies(name, timezone)';

/**
 * Persona logueada, o null si no hay sesión o la cuenta no está enlazada a
 * ninguna persona. Usa getClaims() y no getSession(): valida la firma del
 * token en vez de confiar en la cookie. cache() evita repetir la consulta
 * cuando el layout y la página la piden en el mismo pedido.
 */
export const getCurrentMember = cache(async (): Promise<CurrentMember | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return null;

  const { data } = await supabase.from('members').select(MEMBER_COLUMNS).eq('user_id', userId).maybeSingle();
  if (!data) return null;

  return {
    id: data.id,
    fullName: data.full_name,
    role: data.role,
    companyName: data.company.name,
    timeZone: data.company.timezone,
  };
});

export type HomeLink = { href: string; label: string };

/** Pantalla de inicio que le corresponde a cada uno. Los dos roles empiezan en reservas. */
export function homeFor(member: CurrentMember | null): HomeLink {
  if (!member) return { href: ROUTES.login, label: 'Ingresar' };
  return { href: ROUTES.bookings, label: BOOKINGS_TITLES[member.role] };
}

/**
 * Las guardas de la UI solo deciden qué pantalla mostrar. Aunque se
 * salteen, la RLS de la base sigue impidiendo leer o escribir datos ajenos.
 */
export async function requireMember(): Promise<CurrentMember> {
  const member = await getCurrentMember();
  if (!member) redirect(ROUTES.login);
  return member;
}

export async function requireAdmin(): Promise<CurrentMember> {
  const member = await requireMember();
  if (member.role !== ROLES.admin) redirect(ROUTES.bookings);
  return member;
}
