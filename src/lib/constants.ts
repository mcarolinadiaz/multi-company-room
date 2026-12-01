export const APP_NAME = 'Salas';

export const ROUTES = {
  home: '/',
  login: '/login',
  bookings: '/reservas',
  rooms: '/salas',
  members: '/usuarios',
  report: '/reporte',
} as const;

export const PUBLIC_ROUTES: readonly string[] = [ROUTES.login];

export const ROLES = {
  admin: 'admin',
  collaborator: 'collaborator',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  collaborator: 'Colaborador',
};
