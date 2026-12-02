import { DataTable, type Column } from '@/components/ui/data-table';
import { formatMonth, LOCALE } from '@/lib/dates';
import type { ReportRow } from './queries';

// Horas con un decimal, en el formato local: «24,5».
const hoursFormat = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const COLUMNS: Column<ReportRow>[] = [
  { header: 'Área', cell: (row) => <span className="font-medium">{row.area}</span> },
  { header: 'Usuarios', align: 'center', cell: (row) => row.people },
  { header: 'Reservas', align: 'center', cell: (row) => row.bookings },
  { header: 'Horas reservadas', align: 'center', cell: (row) => hoursFormat.format(row.hours) },
];

/** Una fila de título por mes («Diciembre 2026») y debajo sus áreas, como en el mockup. */
export function ReportTable({ rows }: { rows: readonly ReportRow[] }) {
  return (
    <DataTable
      caption="Reporte de ocupación por área y mes"
      columns={COLUMNS}
      rows={rows}
      getRowKey={(row) => `${row.month}-${row.area}`}
      groupBy={(row) => formatMonth(row.month)}
      emptyMessage="Todavía no hay reservas activas para el reporte."
    />
  );
}
