'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import type { NavItem } from '@/lib/nav';

// Es Client Component solo porque necesita la ruta actual para marcar el ítem activo.
export function NavLink({ item }: { item: NavItem }) {
  const isActive = usePathname().startsWith(item.href);

  return (
    <Link
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      className={isActive ? 'nav-link nav-link-active' : 'nav-link'}
    >
      <Icon name={item.icon} />
      {item.label}
    </Link>
  );
}
