import { REPORT_CSV_FILENAME, reportToCsv } from '@/features/report/csv';
import { getOccupancyReport } from '@/features/report/queries';
import { requireAdmin } from '@/lib/auth';

/** Descarga del reporte en CSV. Solo el admin; los datos son los mismos que muestra la pantalla. */
export async function GET() {
  await requireAdmin();
  const rows = await getOccupancyReport();

  return new Response(reportToCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${REPORT_CSV_FILENAME}"`,
      'Cache-Control': 'no-store',
    },
  });
}
