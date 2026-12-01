import { BOOKING_STATUS } from './constants';
import type { BookingListItem } from './queries';

/**
 * Estado que se muestra en la grilla. «Finalizada» no se guarda en la base: depende solo de la hora,
 * así que se calcula al mostrar. En la base sigue activa, porque la sala se usó y cuenta en el reporte.
 */
export const DISPLAY_STATUS = {
  active: 'active',
  finished: 'finished',
  cancelled: 'cancelled',
} as const;

export type DisplayStatus = (typeof DISPLAY_STATUS)[keyof typeof DISPLAY_STATUS];

export function displayStatus(booking: Pick<BookingListItem, 'status' | 'endsAt'>, now: Date): DisplayStatus {
  if (booking.status === BOOKING_STATUS.cancelled) return DISPLAY_STATUS.cancelled;
  return booking.endsAt <= now ? DISPLAY_STATUS.finished : DISPLAY_STATUS.active;
}
