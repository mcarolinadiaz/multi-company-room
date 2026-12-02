import { describe, expect, test } from 'vitest';
import { formatDate, formatIsoDate, formatMonth, formatTime, utcToZoned, zonedToUtc } from './dates';

const GUAYAQUIL = 'America/Guayaquil'; // UTC-5 todo el año
const NEW_YORK = 'America/New_York'; // con horario de verano: sirve para probar el cambio de hora

describe('zonedToUtc', () => {
  test('convierte la hora local de la empresa a UTC', () => {
    expect(zonedToUtc({ date: '2026-12-15', time: '10:00' }, GUAYAQUIL).toISOString()).toBe('2026-12-15T15:00:00.000Z');
  });

  test('pasa al día siguiente en UTC si la hora local es de noche', () => {
    expect(zonedToUtc({ date: '2026-12-15', time: '22:00' }, GUAYAQUIL).toISOString()).toBe('2026-12-16T03:00:00.000Z');
  });

  test('usa el desfase correcto antes y después del cambio de horario de verano', () => {
    // El 8/3/2026 Nueva York pasa de UTC-5 a UTC-4.
    expect(zonedToUtc({ date: '2026-03-07', time: '12:00' }, NEW_YORK).toISOString()).toBe('2026-03-07T17:00:00.000Z');
    expect(zonedToUtc({ date: '2026-03-08', time: '12:00' }, NEW_YORK).toISOString()).toBe('2026-03-08T16:00:00.000Z');
  });
});

describe('utcToZoned', () => {
  test('devuelve la fecha y la hora locales en el formato de los formularios', () => {
    expect(utcToZoned(new Date('2026-12-16T03:00:00Z'), GUAYAQUIL)).toEqual({ date: '2026-12-15', time: '22:00' });
  });

  test('es la inversa de zonedToUtc', () => {
    const local = { date: '2026-03-08', time: '09:15' };
    expect(utcToZoned(zonedToUtc(local, NEW_YORK), NEW_YORK)).toEqual(local);
  });
});

describe('formatos de pantalla', () => {
  const instant = new Date('2026-12-16T03:00:00Z');

  test('fecha y hora en la zona de la empresa', () => {
    expect(formatDate(instant, GUAYAQUIL)).toBe('15/12/2026');
    expect(formatTime(instant, GUAYAQUIL)).toBe('22:00');
  });

  test('fecha sin hora y mes, sin pasar por zonas horarias', () => {
    expect(formatIsoDate('2026-12-15')).toBe('15/12/2026');
    expect(formatMonth('2026-12-01')).toBe('Diciembre 2026');
  });
});
