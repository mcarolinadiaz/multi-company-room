'use client';

import { useId, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/icon';

type SidebarMenuProps = {
  /** Logo y empresa: siempre visibles, a la izquierda de la hamburguesa. */
  brand: ReactNode;
  /** Menú y usuario: en mobile se muestran al tocar la hamburguesa; desde md, siempre. */
  children: ReactNode;
};

/**
 * Menú lateral plegable en mobile. Se guarda en qué ruta se abrió: al navegar a otra, queda cerrado
 * solo (sin efectos). Desde md la hamburguesa no se ve y el menú está siempre abierto.
 */
export function SidebarMenu({ brand, children }: SidebarMenuProps) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const isOpen = openOn === pathname;
  const panelId = useId();

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        {brand}
        <button
          type="button"
          onClick={() => setOpenOn(isOpen ? null : pathname)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
          className="nav-link cursor-pointer px-2.5 md:hidden"
        >
          <Icon name={isOpen ? 'close' : 'menu'} />
        </button>
      </div>
      <div id={panelId} className={`${isOpen ? 'flex' : 'hidden'} flex-1 flex-col gap-7 md:flex`}>
        {children}
      </div>
    </>
  );
}
