import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: string;
  /** Botones del encabezado, por ejemplo «Exportar CSV». */
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {/* En mobile los botones van debajo del título, centrados; desde md, a la derecha. */}
      {actions && <div className="flex w-full justify-center md:w-auto">{actions}</div>}
    </header>
  );
}
