import { z } from 'zod';
import { ROUTES } from '@/lib/constants';
import { PAGE_SEARCH_PARAM } from './constants';

// La URL la puede escribir cualquiera: un valor inválido vuelve a la página 1 en lugar de fallar.
const listParamsSchema = z.object({
  [PAGE_SEARCH_PARAM]: z.coerce.number().int().min(1).catch(1),
});

export function parsePage(searchParams: Record<string, string | string[] | undefined>): number {
  return listParamsSchema.parse(searchParams)[PAGE_SEARCH_PARAM];
}

/** URL de una página de la grilla. La página 1 queda sin parámetro, para que el link quede limpio. */
export function bookingsHref(page: number): string {
  return page > 1 ? `${ROUTES.bookings}?${PAGE_SEARCH_PARAM}=${page}` : ROUTES.bookings;
}
