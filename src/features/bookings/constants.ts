import type { Enums } from '@/lib/supabase/database.types';

export type BookingStatus = Enums<'booking_status'>;

export const BOOKING_STATUS = {
  active: 'active',
  cancelled: 'cancelled',
} as const satisfies Record<string, BookingStatus>;

export const BOOKINGS_PAGE_SIZE = 50;

// Nombre del parámetro de la URL: /reservas?pagina=2
export const PAGE_SEARCH_PARAM = 'pagina';
