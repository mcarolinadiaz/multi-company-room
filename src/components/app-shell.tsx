import type { ReactNode } from 'react';
import type { CurrentMember } from '@/lib/auth';
import { Sidebar } from './sidebar';

/**
 * Marco de las pantallas con sesión: menú lateral + contenido. Lo usan el layout de (app) y la 404.
 * Desde md el alto queda fijo en la ventana: el menú se ve siempre completo y solo hace scroll el contenido.
 */
export function AppShell({ member, children }: { member: CurrentMember; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row md:overflow-hidden">
      <Sidebar member={member} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-8 md:overflow-y-auto md:px-10">{children}</main>
    </div>
  );
}
