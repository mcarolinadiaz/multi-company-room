import Link from 'next/link';

type PaginationProps = {
  /** Página actual, empezando en 1. */
  page: number;
  pageSize: number;
  total: number;
  /** Arma la URL de una página; así la página y el resto de los filtros viven en la URL. */
  hrefFor: (page: number) => string;
};

/** «Mostrando 1–50 de 540» con Anterior / Siguiente. Son links: funciona sin JavaScript. */
export function Pagination({ page, pageSize, total, hrefFor }: PaginationProps) {
  if (total === 0) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const hasPrevious = page > 1;
  const hasNext = last < total;

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <p>
        Mostrando {first}–{last} de {total}
      </p>
      {(hasPrevious || hasNext) && (
        <div className="flex gap-2">
          <PageLink href={hasPrevious ? hrefFor(page - 1) : null} label="‹ Anterior" />
          <PageLink href={hasNext ? hrefFor(page + 1) : null} label="Siguiente ›" />
        </div>
      )}
    </nav>
  );
}

function PageLink({ href, label }: { href: string | null; label: string }) {
  if (!href) {
    return (
      <span aria-disabled="true" className="btn cursor-not-allowed opacity-50">
        {label}
      </span>
    );
  }
  return (
    <Link href={href} className="btn">
      {label}
    </Link>
  );
}
