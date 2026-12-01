import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = { title: 'Reservas' };

// Provisoria: el formulario y la grilla se agregan en la etapa 2.
export default function BookingsPage() {
  return <PageHeader title="Reservas" />;
}
