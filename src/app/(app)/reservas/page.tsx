import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { BookingsTable } from '@/features/bookings/bookings-table';
import { BOOKINGS_PAGE_SIZE } from '@/features/bookings/constants';
import { listBookings } from '@/features/bookings/queries';
import { bookingsHref, parsePage } from '@/features/bookings/search-params';
import { requireMember } from '@/lib/auth';
import { BOOKINGS_TITLES, ROLES } from '@/lib/constants';

export async function generateMetadata(): Promise<Metadata> {
  const member = await requireMember();
  return { title: BOOKINGS_TITLES[member.role] };
}

/** Una sola página para los dos roles (pantallas 2 y 7 del mockup): la RLS decide qué reservas vuelven. */
export default async function BookingsPage({ searchParams }: PageProps<'/reservas'>) {
  const member = await requireMember();
  const page = parsePage(await searchParams);
  const { bookings, total } = await listBookings(page);
  const isAdmin = member.role === ROLES.admin;

  return (
    <>
      <PageHeader
        title={BOOKINGS_TITLES[member.role]}
        description={isAdmin ? 'Todas las reservas de tu empresa.' : 'Las salas que reservaste.'}
      />
      <BookingsTable
        bookings={bookings}
        timeZone={member.timeZone}
        showMember={isAdmin}
        now={new Date()}
        footer={
          total > 0 && <Pagination page={page} pageSize={BOOKINGS_PAGE_SIZE} total={total} hrefFor={bookingsHref} />
        }
      />
    </>
  );
}
