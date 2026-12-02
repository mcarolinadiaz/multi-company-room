import type { Metadata } from 'next';
import { FormCard } from '@/components/ui/form-card';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { CSV_COLUMNS } from '@/features/members/csv';
import { ImportForm } from '@/features/members/import-form';
import { MembersTable } from '@/features/members/members-table';
import { listMembers } from '@/features/members/queries';
import { requireAdmin } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
import { PAGE_SIZE, pageHref, parsePage } from '@/lib/pagination';

export const metadata: Metadata = { title: 'Usuarios' };

/** Pantalla Usuarios del mockup: solo el admin (un colaborador vuelve a sus reservas). */
export default async function MembersPage({ searchParams }: PageProps<'/usuarios'>) {
  await requireAdmin();
  const page = parsePage(await searchParams);
  const { members, total } = await listMembers(page);

  return (
    <>
      <PageHeader title="Usuarios" description="Personas de la empresa. Se cargan con un archivo CSV." />
      <FormCard title="Carga masiva">
        <p className="text-sm leading-relaxed text-muted">
          Columnas:{' '}
          {CSV_COLUMNS.map((column, index) => (
            <span key={column}>
              {index > 0 && ', '}
              <code className="rounded-md bg-canvas px-1.5 py-0.5 font-mono text-[13px] text-ink">{column}</code>
            </span>
          ))}
          . Si una fila tiene errores, no se guarda ninguna.
        </p>
        <ImportForm />
      </FormCard>
      <MembersTable
        members={members}
        footer={
          total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              hrefFor={(target) => pageHref(ROUTES.members, target)}
            />
          )
        }
      />
    </>
  );
}
