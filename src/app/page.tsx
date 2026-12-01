import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';

// Reservas es la pantalla común a los dos roles, así que es el inicio.
export default function Home() {
  redirect(ROUTES.bookings);
}
