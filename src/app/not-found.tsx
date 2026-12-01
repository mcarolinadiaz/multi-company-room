import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { getCurrentMember, homeFor } from '@/lib/auth';

export const metadata: Metadata = { title: 'Página no encontrada' };

/**
 * 404 de toda la app: rutas que no existen y llamadas a notFound().
 * Responde con estado 404 y ofrece volver al inicio del usuario, sin redirigir solo:
 * una redirección automática con demora no cumple WCAG 2.2.1 (técnica F41).
 * Con sesión se muestra dentro del marco de la app, con el menú, para que el usuario no pierda la orientación.
 * Es solo de servidor porque Next.js carga los componentes de cliente de este archivo en todas las páginas.
 */
export default async function NotFound() {
  const member = await getCurrentMember();
  const home = homeFor(member);

  const card = (
    <section className="card w-full max-w-sm text-center">
      <p className="font-display text-5xl font-semibold text-accent">404</p>
      <h1 className="mt-2 text-xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2 mb-6 text-sm text-muted">Puede que la dirección esté mal escrita o que la página ya no exista.</p>
      <Link href={home.href} className="btn btn-primary w-full">
        Ir a {home.label}
      </Link>
    </section>
  );

  // Sin persona vinculada no hay menú que mostrar (sin sesión, el proxy ya mandó al login).
  if (!member) return <main className="flex min-h-dvh items-center justify-center px-4">{card}</main>;

  return (
    <AppShell member={member}>
      <div className="flex flex-1 items-center justify-center">{card}</div>
    </AppShell>
  );
}
