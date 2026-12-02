import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type ReportRow = {
  /** Primer día del mes, en la zona de la empresa: «2026-12-01». */
  month: string;
  area: string;
  people: number;
  bookings: number;
  hours: number;
};

/**
 * Reservas activas por área y mes, del más reciente al más viejo. La base agrupa las áreas con
 * menos de 5 personas en «Otras áreas» (última en cada mes) y solo responde a un admin, sobre su empresa.
 */
export async function getOccupancyReport(): Promise<ReportRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('occupancy_report');
  if (error) throw new Error('No se pudo cargar el reporte', { cause: error });
  return data.map(({ month, area, people, bookings, hours }) => ({ month, area, people, bookings, hours }));
}
