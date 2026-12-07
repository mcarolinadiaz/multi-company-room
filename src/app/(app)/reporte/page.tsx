import type { Metadata } from 'next';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/ui/page-header';
import { REPORT_MIN_GROUP_SIZE } from '@/features/report/constants';
import { getOccupancyReport } from '@/features/report/queries';
import { ReportTable } from '@/features/report/report-table';
import { requireAdmin } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';

export const metadata: Metadata = { title: 'Reporte de ocupación' };

/** Reporte de ocupación y su exportación a CSV: solo el admin (un colaborador vuelve a sus reservas). */
export default async function ReportPage() {
  await requireAdmin();
  const rows = await getOccupancyReport();

  return (
    <>
      <PageHeader
        title="Reporte de ocupación"
        description="Reservas activas por área y por mes."
        actions={
          // Link y no botón: la descarga la hace el navegador desde el route handler, sin JavaScript.
          <a href={ROUTES.reportCsv} download className="btn btn-primary">
            <Icon name="download" />
            Exportar CSV
          </a>
        }
      />
      <p className="flex items-start gap-3 rounded-xl bg-accent/10 px-4 py-3.5 text-sm leading-relaxed text-accent-strong">
        <span className="flex-none">
          <Icon name="shield" size={20} />
        </span>
        Para proteger a las personas, las áreas con menos de {REPORT_MIN_GROUP_SIZE} usuarios se agrupan como «Otras
        áreas».
      </p>
      <ReportTable rows={rows} />
    </>
  );
}
