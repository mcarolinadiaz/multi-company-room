import { z } from 'zod';
import { zonedToUtc } from '@/lib/dates';

// Nombres de los campos, compartidos entre el formulario y la Server Action.
export const BOOKING_FIELDS = {
  room: 'room_id',
  date: 'date',
  start: 'start_time',
  end: 'end_time',
} as const;

export type BookingFieldName = (typeof BOOKING_FIELDS)[keyof typeof BOOKING_FIELDS];

/** Las horas van en intervalos de 15 minutos (00, 15, 30, 45); también es la duración mínima. */
export const BOOKING_STEP_MINUTES = 15;

// Igual que la restricción bookings_valid_range de la base: la app avisa antes, la base lo garantiza.
const MINUTE_MS = 60 * 1000;
const MIN_DURATION_MS = BOOKING_STEP_MINUTES * MINUTE_MS;
const MAX_DURATION_HOURS = 12;
const MAX_DURATION_MS = MAX_DURATION_HOURS * 60 * MINUTE_MS;

/** «HH:MM» con minutos múltiplos del intervalo. */
const steppedTime = (error: string) =>
  z.iso.time({ precision: -1, error }).refine((time) => Number(time.slice(3, 5)) % BOOKING_STEP_MINUTES === 0, {
    error: `Las horas deben ir en intervalos de ${BOOKING_STEP_MINUTES} minutos.`,
  });

const durationMs = (booking: { startsAt: Date; endsAt: Date }) => booking.endsAt.getTime() - booking.startsAt.getTime();

/**
 * Validación de una reserva, la misma para crear y modificar. Recibe la zona horaria de la empresa
 * (la fecha y las horas del formulario son locales), la hora actual (no se reserva en el pasado) y si
 * se crea o se modifica.
 * Devuelve los datos listos para guardar: { roomId, startsAt, endsAt } en UTC.
 * Que la sala sea de la empresa y que no haya solapamientos lo controla la base.
 */
export function bookingSchema(timeZone: string, now: Date, kind: 'create' | 'update') {
  return (
    z
      .object({
        [BOOKING_FIELDS.room]: z.uuid({ error: 'La sala seleccionada no es válida.' }),
        [BOOKING_FIELDS.date]: z.iso.date({ error: 'Fecha inválida.' }),
        [BOOKING_FIELDS.start]: steppedTime('Hora de inicio inválida.'),
        [BOOKING_FIELDS.end]: steppedTime('Hora de fin inválida.'),
      })
      .transform((form) => ({
        roomId: form[BOOKING_FIELDS.room],
        startsAt: zonedToUtc({ date: form[BOOKING_FIELDS.date], time: form[BOOKING_FIELDS.start] }, timeZone),
        endsAt: zonedToUtc({ date: form[BOOKING_FIELDS.date], time: form[BOOKING_FIELDS.end] }, timeZone),
      }))
      .refine((booking) => booking.endsAt > booking.startsAt, {
        error: 'La hora de fin debe ser posterior a la de inicio.',
      })
      .refine((booking) => durationMs(booking) >= MIN_DURATION_MS, {
        error: `La reserva debe durar al menos ${BOOKING_STEP_MINUTES} minutos.`,
      })
      .refine((booking) => durationMs(booking) <= MAX_DURATION_MS, {
        error: `La reserva no puede superar las ${MAX_DURATION_HOURS} horas.`,
      })
      // Al modificar, la reserva puede estar en curso (por ejemplo, para extenderla si la reunión se alarga):
      // alcanza con que termine en el futuro.
      .refine((booking) => kind === 'update' || booking.startsAt > now, {
        error: 'No se permiten reservas en horarios pasados.',
      })
      .refine((booking) => booking.endsAt > now, { error: 'La reserva no puede terminar en un horario pasado.' })
  );
}
