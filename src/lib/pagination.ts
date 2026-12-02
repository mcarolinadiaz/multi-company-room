import { z } from 'zod';

/** Filas por página en todas las grillas paginadas. */
export const PAGE_SIZE = 50;

// Nombre del parámetro de la URL: /reservas?pagina=2
const PAGE_SEARCH_PARAM = 'pagina';

// La URL la puede escribir cualquiera: un valor inválido vuelve a la página 1 en lugar de fallar.
const pageParamsSchema = z.object({
  [PAGE_SEARCH_PARAM]: z.coerce.number().int().min(1).catch(1),
});

export function parsePage(searchParams: Record<string, string | string[] | undefined>): number {
  return pageParamsSchema.parse(searchParams)[PAGE_SEARCH_PARAM];
}

/** URL de una página de una grilla. La página 1 queda sin parámetro, para que el link quede limpio. */
export function pageHref(route: string, page: number): string {
  return page > 1 ? `${route}?${PAGE_SEARCH_PARAM}=${page}` : route;
}

/** Primera y última fila de la página (desde 0), para .range() de Supabase: la base pagina con LIMIT/OFFSET. */
export function pageRange(page: number): [from: number, to: number] {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1];
}
