/**
 * Fechas en la zona horaria de la empresa.
 * La base guarda instantes en UTC (timestamptz); los formularios y la grilla usan la fecha y la hora
 * locales de la empresa, sin importar la zona horaria del navegador ni la del servidor.
 * Usa Intl, que traen Node y los navegadores: Temporal todavía no está disponible en Node 24.
 */

export const LOCALE = 'es-EC';
const MINUTE_MS = 60_000;

/** Fecha y hora locales, en el formato de <input type="date"> (AAAA-MM-DD) y <input type="time"> (HH:MM). */
export type ZonedDateTime = { date: string; time: string };

/** Diferencia con UTC, en minutos, de la zona horaria en ese instante. Guayaquil: -300. */
function offsetMinutes(instant: Date, timeZone: string): number {
  const label = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(label ?? '');
  if (!match) return 0; // «GMT» a secas: la zona es UTC.
  const [, sign, hours, minutes] = match;
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
}

/** Fecha y hora locales de la empresa → instante UTC, para guardar en la base. */
export function zonedToUtc({ date, time }: ZonedDateTime, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  // El desfase se calcula dos veces por si ese día hay cambio de horario de verano.
  const firstGuess = wallClockAsUtc - offsetMinutes(new Date(wallClockAsUtc), timeZone) * MINUTE_MS;
  return new Date(wallClockAsUtc - offsetMinutes(new Date(firstGuess), timeZone) * MINUTE_MS);
}

/** Instante UTC → fecha y hora locales de la empresa, para cargar un formulario. */
export function utcToZoned(instant: Date, timeZone: string): ZonedDateTime {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** «15/12/2026» */
export function formatDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    instant,
  );
}

/** «2026-12-15» → «15/12/2026»: una fecha sin hora, que no pasa por zonas horarias. */
export function formatIsoDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** «2026-12-01» → «Diciembre 2026»: el mes de una fecha sin hora, que no pasa por zonas horarias. */
export function formatMonth(isoDate: string): string {
  const parts = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(
    new Date(`${isoDate}T00:00:00Z`),
  );
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${year}`;
}

/** «14:30» */
export function formatTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    instant,
  );
}
