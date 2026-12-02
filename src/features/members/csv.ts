import 'server-only';
import Papa from 'papaparse';

/** Columnas del CSV, con los nombres que espera la función import_members de la base. */
export const CSV_COLUMNS = ['nombre', 'correo', 'area'] as const;

export type CsvMember = Record<(typeof CSV_COLUMNS)[number], string>;

/** «Área » → «area»: los encabezados se comparan sin mayúsculas, tildes ni espacios de más. */
function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/**
 * Lee el CSV. Papa Parse detecta el separador (Excel en español guarda con «;»), respeta las comillas
 * y quita la marca BOM que agrega Excel al principio. La validación de cada fila la hace la base.
 */
export function parseMembersCsv(text: string): { rows: CsvMember[] } | { error: string } {
  const result = Papa.parse<Record<string, string | undefined>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizeHeader,
  });

  if (result.errors.some((error) => error.type === 'Quotes')) {
    return { error: 'El archivo no tiene un formato CSV válido.' };
  }
  const missing = CSV_COLUMNS.filter((column) => !result.meta.fields?.includes(column));
  if (missing.length > 0) {
    return { error: `Faltan columnas en el archivo: ${missing.join(', ')}.` };
  }

  // Solo las tres columnas: las demás se ignoran.
  const rows = result.data.map((row) => ({
    nombre: row.nombre ?? '',
    correo: row.correo ?? '',
    area: row.area ?? '',
  }));
  return { rows };
}
