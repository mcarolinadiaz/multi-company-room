import { describe, expect, test } from 'vitest';
import { BOOKING_FIELDS, bookingSchema } from './schema';

const TIME_ZONE = 'America/Guayaquil'; // UTC-5
const NOW = new Date('2026-12-10T15:00:00Z'); // 10/12/2026, 10:00 en Guayaquil
const ROOM_ID = '3f1c2a4e-8b7d-4c6e-9a1f-2b3c4d5e6f70';

/** Formulario de reserva; por defecto, mañana de 09:00 a 10:00. */
function form(overrides: Partial<Record<string, string>> = {}) {
  return {
    [BOOKING_FIELDS.room]: ROOM_ID,
    [BOOKING_FIELDS.date]: '2026-12-11',
    [BOOKING_FIELDS.start]: '09:00',
    [BOOKING_FIELDS.end]: '10:00',
    ...overrides,
  };
}

/** Primer mensaje de error, el que se le muestra al usuario; undefined si es válido. */
function firstError(kind: 'create' | 'update', overrides: Partial<Record<string, string>> = {}) {
  const result = bookingSchema(TIME_ZONE, NOW, kind).safeParse(form(overrides));
  return result.success ? undefined : result.error.issues[0].message;
}

describe('bookingSchema', () => {
  test('devuelve la sala y el horario en UTC', () => {
    const result = bookingSchema(TIME_ZONE, NOW, 'create').parse(form());
    expect(result).toEqual({
      roomId: ROOM_ID,
      startsAt: new Date('2026-12-11T14:00:00Z'),
      endsAt: new Date('2026-12-11T15:00:00Z'),
    });
  });

  test('rechaza una sala que no es un identificador válido', () => {
    expect(firstError('create', { [BOOKING_FIELDS.room]: 'sala-1' })).toBe('La sala seleccionada no es válida.');
  });

  test('las horas van en intervalos de 15 minutos', () => {
    expect(firstError('create', { [BOOKING_FIELDS.start]: '09:10' })).toBe(
      'Las horas deben ir en intervalos de 15 minutos.',
    );
  });

  test('la hora de fin tiene que ser posterior a la de inicio', () => {
    expect(firstError('create', { [BOOKING_FIELDS.end]: '08:00' })).toBe(
      'La hora de fin debe ser posterior a la de inicio.',
    );
  });

  test('dura entre 15 minutos y 12 horas', () => {
    expect(firstError('create', { [BOOKING_FIELDS.end]: '09:15' })).toBeUndefined();
    expect(firstError('create', { [BOOKING_FIELDS.start]: '08:00', [BOOKING_FIELDS.end]: '20:00' })).toBeUndefined();
    expect(firstError('create', { [BOOKING_FIELDS.start]: '08:00', [BOOKING_FIELDS.end]: '20:15' })).toBe(
      'La reserva no puede superar las 12 horas.',
    );
  });

  describe('horarios pasados', () => {
    // Hoy de 09:00 a 11:00: ya empezó (son las 10:00) pero no terminó.
    const inProgress = { [BOOKING_FIELDS.date]: '2026-12-10', [BOOKING_FIELDS.end]: '11:00' };

    test('al crear, no se permite un horario que ya empezó', () => {
      expect(firstError('create', inProgress)).toBe('No se permiten reservas en horarios pasados.');
    });

    test('al modificar, se permite una reserva en curso (por ejemplo, para extenderla)', () => {
      expect(firstError('update', inProgress)).toBeUndefined();
    });

    test('al modificar, no se permite que termine en el pasado', () => {
      expect(
        firstError('update', {
          [BOOKING_FIELDS.date]: '2026-12-10',
          [BOOKING_FIELDS.start]: '08:00',
          [BOOKING_FIELDS.end]: '09:00',
        }),
      ).toBe('La reserva no puede terminar en un horario pasado.');
    });
  });
});
