import { describe, expect, test } from 'vitest';
import { parseMembersCsv } from './csv';

describe('parseMembersCsv', () => {
  test('lee un CSV separado por comas', () => {
    expect(parseMembersCsv('nombre,correo,area\nLucía Pérez,lucia@empresa.test,Ventas\n')).toEqual({
      rows: [{ nombre: 'Lucía Pérez', correo: 'lucia@empresa.test', area: 'Ventas' }],
    });
  });

  test('lee un CSV de Excel en español: separado por «;», con BOM y encabezados con mayúsculas y tilde', () => {
    expect(parseMembersCsv('﻿Nombre;Correo;Área\r\nDiego Ruiz;diego@empresa.test;Tecnología\r\n')).toEqual({
      rows: [{ nombre: 'Diego Ruiz', correo: 'diego@empresa.test', area: 'Tecnología' }],
    });
  });

  test('respeta las comillas de un campo que tiene comas', () => {
    expect(parseMembersCsv('nombre,correo,area\n"Pérez, Lucía",lucia@empresa.test,Ventas')).toEqual({
      rows: [{ nombre: 'Pérez, Lucía', correo: 'lucia@empresa.test', area: 'Ventas' }],
    });
  });

  test('ignora las líneas vacías y las columnas que sobran', () => {
    const csv =
      'nombre,correo,area,telefono\nAna,ana@empresa.test,Ventas,123\n\n  \nLuis,luis@empresa.test,Ventas,456\n';
    expect(parseMembersCsv(csv)).toEqual({
      rows: [
        { nombre: 'Ana', correo: 'ana@empresa.test', area: 'Ventas' },
        { nombre: 'Luis', correo: 'luis@empresa.test', area: 'Ventas' },
      ],
    });
  });

  test('avisa qué columnas faltan', () => {
    expect(parseMembersCsv('nombre,email\nAna,ana@empresa.test')).toEqual({
      error: 'Faltan columnas en el archivo: correo, area.',
    });
  });
});
