import type { Metadata } from 'next';
import { FormCard } from '@/components/ui/form-card';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { createBooking } from '@/features/bookings/actions';
import { BookingForm } from '@/features/bookings/booking-form';
import { BookingsTable } from '@/features/bookings/bookings-table';
import { listBookings } from '@/features/bookings/queries';
import { listRooms } from '@/features/rooms/queries';
import { requireMember } from '@/lib/auth';
import { BOOKINGS_TITLES, ROLES, ROUTES } from '@/lib/constants';
import { utcToZoned } from '@/lib/dates';
import { PAGE_SIZE, pageHref, parsePage } from '@/lib/pagination';

export async function generateMetadata(): Promise<Metadata> {
  const member = await requireMember();
  return { title: BOOKINGS_TITLES[member.role] };
}

/** Una sola página para los dos roles (pantallas 2 y 7 del mockup): la RLS decide qué reservas vuelven. */
export default async function BookingsPage({ searchParams }: PageProps<'/reservas'>) {
  const member = await requireMember();
  const page = parsePage(await searchParams);
  const [{ bookings, total }, rooms] = await Promise.all([listBookings(page), listRooms()]);
  const isAdmin = member.role === ROLES.admin;
  const now = new Date();
  const minDate = utcToZoned(now, member.timeZone).date;

  return (
    <>
      <PageHeader
        title={BOOKINGS_TITLES[member.role]}
        description={isAdmin ? 'Todas las reservas de la empresa.' : 'Reservas propias.'}
      />
      <FormCard title="Nueva reserva">
        <BookingForm
          action={createBooking}
          rooms={rooms}
          minDate={minDate}
          submitLabel="Reservar"
          pendingLabel="Reservando…"
        />
      </FormCard>
      <BookingsTable
        bookings={bookings}
        timeZone={member.timeZone}
        showMember={isAdmin}
        now={now}
        rooms={rooms}
        minDate={minDate}
        footer={
          total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              hrefFor={(target) => pageHref(ROUTES.bookings, target)}
            />
          )
        }
      />
    </>
  );
}
