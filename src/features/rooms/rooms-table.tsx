import { DataTable, type Column } from '@/components/ui/data-table';
import { formatDate } from '@/lib/dates';
import type { Room } from './queries';

export function RoomsTable({ rooms, timeZone }: { rooms: readonly Room[]; timeZone: string }) {
  const columns: Column<Room>[] = [
    { header: 'Sala', cell: (room) => <span className="font-medium">{room.name}</span> },
    { header: 'Capacidad', cell: (room) => `${room.capacity} personas` },
    { header: 'Creada', cell: (room) => formatDate(room.createdAt, timeZone) },
  ];

  return (
    <DataTable
      caption="Salas"
      columns={columns}
      rows={rooms}
      getRowKey={(room) => room.id}
      emptyMessage="Todavía no hay salas."
    />
  );
}
