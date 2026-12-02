import 'server-only';
import Papa from 'papaparse';
import type { ReportRow } from './queries';

export const REPORT_CSV_FILENAME = 'reporte-ocupacion.csv';

// Marca BOM: sin ella, Excel muestra mal las tildes de un CSV en UTF-8 («Ã¡rea»).
const UTF8_BOM = '﻿';

/**
 * El reporte en CSV estándar (separado por comas). Datos sin formato de pantalla, para que otro
 * programa los pueda procesar: el mes como «2026-12» y las horas con punto decimal. Papa Parse pone
 * comillas donde hace falta (por ejemplo, un área con una coma en el nombre).
 */
export function reportToCsv(rows: readonly ReportRow[]): string {
  // Encabezados explícitos: así el archivo los tiene aunque el reporte no tenga filas.
  const csv = Papa.unparse({
    fields: ['mes', 'area', 'usuarios', 'reservas', 'horas'],
    data: rows.map((row) => [row.month.slice(0, 7), row.area, row.people, row.bookings, row.hours]),
  });
  return `${UTF8_BOM}${csv}`;
}
