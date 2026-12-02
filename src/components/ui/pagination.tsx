import Link from 'next/link';
import { PAGE_SIZE, pageHref } from '@/lib/pagination';

type PaginationProps = {
  /** Ruta de la grilla: la página va en la URL (/reservas?pagina=2). */
  route: string;
  /** Página actual, empezando en 1. */
  page: number;
  total: number;
};

/** «Mostrando 1–50 de 540» con primera, anterior, siguiente y última página. Son links: funciona sin JavaScript. */
export function Pagination({ route, page, total }: PaginationProps) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  const lastPage = Math.ceil(total / PAGE_SIZE);
  const hrefFor = (target: number) => pageHref(route, target);
  const hasPrevious = page > 1;
  const hasNext = page < lastPage;

  return (
    // En mobile, el texto y los botones uno debajo del otro y centrados; desde md, en una fila.
    <nav
      aria-label="Paginación"
      className="flex flex-col items-center gap-3 text-sm text-muted md:flex-row md:justify-between"
    >
      <p>
        Mostrando {first}–{last} de {total}
      </p>
      {(hasPrevious || hasNext) && (
        <div className="flex gap-2">
          <PageLink href={hasPrevious ? hrefFor(1) : null} symbol="«" label="Primera página" />
          <PageLink href={hasPrevious ? hrefFor(page - 1) : null} symbol="‹" label="Página anterior" />
          <PageLink href={hasNext ? hrefFor(page + 1) : null} symbol="›" label="Página siguiente" />
          <PageLink href={hasNext ? hrefFor(lastPage) : null} symbol="»" label="Última página" />
        </div>
      )}
    </nav>
  );
}

// Botones cuadrados con un símbolo: el nombre va en aria-label (lectores de pantalla) y title (al pasar el mouse).
const PAGE_LINK_CLASSES = 'btn w-11 px-0 text-base';

type PageLinkProps = { href: string | null; symbol: string; label: string };

function PageLink({ href, symbol, label }: PageLinkProps) {
  const content = <span aria-hidden="true">{symbol}</span>;
  if (!href) {
    // Sin href no navega; role="link" y aria-disabled lo anuncian como un link deshabilitado.
    return (
      <a
        role="link"
        aria-disabled="true"
        aria-label={label}
        title={label}
        className={`${PAGE_LINK_CLASSES} cursor-not-allowed opacity-50`}
      >
        {content}
      </a>
    );
  }
  // scroll={false}: al cambiar de página la ventana no sube al principio (en mobile la grilla está más abajo).
  return (
    <Link href={href} scroll={false} aria-label={label} title={label} className={PAGE_LINK_CLASSES}>
      {content}
    </Link>
  );
}
