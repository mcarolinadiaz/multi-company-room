import { describe, expect, test } from 'vitest';
import { reportToCsv } from './csv';

describe('reportToCsv', () => {
  const csv = reportToCsv([
    { month: '2026-12-01', area: 'Tecnología', people: 6, bookings: 4, hours: 5 },
    { month: '2026-12-01', area: 'Ventas, Norte', people: 5, bookings: 3, hours: 3.5 },
  ]);

  test('empieza con la marca BOM para que Excel muestre bien las tildes', () => {
    expect(csv.startsWith('﻿')).toBe(true);
  });

  test('una línea de encabezados y una por fila, separadas por comas, con el mes como AAAA-MM', () => {
    expect(csv.slice(1).split('\r\n')).toEqual([
      'mes,area,usuarios,reservas,horas',
      '2026-12,Tecnología,6,4,5',
      '2026-12,"Ventas, Norte",5,3,3.5',
    ]);
  });

  test('sin filas, deja solo los encabezados', () => {
    // Papa Parse deja un salto de línea al final; el estándar CSV lo permite.
    expect(reportToCsv([]).slice(1).trimEnd()).toBe('mes,area,usuarios,reservas,horas');
  });
});
