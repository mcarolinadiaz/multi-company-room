import type { Enums } from '@/lib/supabase/database.types';

export type BookingStatus = Enums<'booking_status'>;

export const BOOKING_STATUS = {
  active: 'active',
  cancelled: 'cancelled',
} as const satisfies Record<string, BookingStatus>;
