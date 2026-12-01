import type { ReactNode } from 'react';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { formatDate, formatTime } from '@/lib/dates';
import { DISPLAY_STATUS, displayStatus, type DisplayStatus } from './display-status';
import type { BookingListItem } from './queries';

const STATUS_BADGES: Record<DisplayStatus, { label: string; tone: BadgeTone }> = {
  active: { label: 'Activa', tone: 'success' },
  finished: { label: 'Finalizada', tone: 'neutral' },
  cancelled: { label: 'Cancelada', tone: 'danger' },
};

type BookingsTableProps = {
  bookings: readonly BookingListItem[];
  timeZone: string;
  /** Solo el admin ve reservas de otras personas; el colaborador ve las suyas y no necesita la columna. */
  showMember: boolean;
  /** Hora de referencia para saber qué reservas ya terminaron; la misma para toda la página. */
  now: Date;
  footer?: ReactNode;
};

export function BookingsTable({ bookings, timeZone, showMember, now, footer }: BookingsTableProps) {
  const memberColumn: Column<BookingListItem> = { header: 'Persona', cell: (booking) => booking.memberName };

  const columns: Column<BookingListItem>[] = [
    { header: 'Sala', cell: (booking) => booking.roomName },
    ...(showMember ? [memberColumn] : []),
    { header: 'Fecha', cell: (booking) => formatDate(booking.startsAt, timeZone) },
    {
      header: 'Horario',
      align: 'center',
      cell: (booking) => `${formatTime(booking.startsAt, timeZone)} - ${formatTime(booking.endsAt, timeZone)}`,
    },
    { header: 'Estado', cell: (booking) => <StatusCell booking={booking} timeZone={timeZone} now={now} /> },
  ];

  return (
    <DataTable
      caption="Reservas"
      columns={columns}
      rows={bookings}
      getRowKey={(booking) => booking.id}
      emptyMessage="No hay reservas para mostrar."
      footer={footer}
    />
  );
}

/** La cancelada sigue en la lista, con la fecha en que se canceló. */
function StatusCell({ booking, timeZone, now }: { booking: BookingListItem; timeZone: string; now: Date }) {
  const status = displayStatus(booking, now);
  const { label, tone } = STATUS_BADGES[status];

  return (
    <div className="flex flex-col items-start gap-1">
      <Badge tone={tone}>{label}</Badge>
      {status === DISPLAY_STATUS.cancelled && booking.cancelledAt && (
        <span className="text-xs text-muted">
          el {formatDate(booking.cancelledAt, timeZone)}, {formatTime(booking.cancelledAt, timeZone)}
        </span>
      )}
    </div>
  );
}
