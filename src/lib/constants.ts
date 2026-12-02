export const APP_NAME = 'Salas';

export const ROUTES = {
  login: '/login',
  bookings: '/reservas',
  rooms: '/salas',
  members: '/usuarios',
  report: '/reporte',
  reportCsv: '/reporte/csv',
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

// Misma pantalla para los dos roles; cambia el título porque el colaborador solo ve las suyas.
export const BOOKINGS_TITLES: Record<Role, string> = {
  admin: 'Reservas',
  collaborator: 'Mis reservas',
};
