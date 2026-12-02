import type { Metadata } from 'next';
import { FormCard } from '@/components/ui/form-card';
import { PageHeader } from '@/components/ui/page-header';
import { listRoomsWithDates } from '@/features/rooms/queries';
import { RoomForm } from '@/features/rooms/room-form';
import { RoomsTable } from '@/features/rooms/rooms-table';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: 'Salas' };

/** Pantalla Salas del mockup: solo el admin (un colaborador vuelve a sus reservas). */
export default async function RoomsPage() {
  const member = await requireAdmin();
  const rooms = await listRoomsWithDates();

  return (
    <>
      <PageHeader title="Salas" description="Salas de reunión de la empresa." />
      <FormCard title="Nueva sala">
        <RoomForm />
      </FormCard>
      <RoomsTable rooms={rooms} timeZone={member.timeZone} />
    </>
  );
}
