import type { NextRequest } from 'next/server';
import { PUBLIC_ROUTES, ROUTES } from '@/lib/constants';
import { redirectWithSession, refreshSession } from '@/lib/supabase/session';

// Chequeo optimista: solo decide si hay sesión. Los permisos reales los
// aplican requireMember/requireAdmin en el servidor y la RLS en la base.
export async function proxy(request: NextRequest) {
  const { response, isAuthenticated } = await refreshSession(request);
  const isPublic = PUBLIC_ROUTES.includes(request.nextUrl.pathname);

  if (!isAuthenticated && !isPublic) {
    return redirectWithSession(request, ROUTES.login, response);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
