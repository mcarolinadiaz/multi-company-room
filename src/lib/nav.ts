import { ROLES, ROUTES, type Role } from '@/lib/constants';
import type { IconName } from '@/components/ui/icon';

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  roles: readonly Role[];
};

const EVERYONE = [ROLES.admin, ROLES.collaborator] as const;
const ADMIN_ONLY = [ROLES.admin] as const;

const NAV_ITEMS: readonly NavItem[] = [
  { href: ROUTES.bookings, label: 'Reservas', icon: 'calendar', roles: EVERYONE },
  { href: ROUTES.rooms, label: 'Salas', icon: 'building', roles: ADMIN_ONLY },
  { href: ROUTES.members, label: 'Usuarios', icon: 'users', roles: ADMIN_ONLY },
  { href: ROUTES.report, label: 'Reporte', icon: 'chart', roles: ADMIN_ONLY },
];

export const navItemsFor = (role: Role) => NAV_ITEMS.filter((item) => item.roles.includes(role));
