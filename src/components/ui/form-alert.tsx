import type { ReactNode } from 'react';

/** Error que se muestra dentro del formulario: en un modal (taparía el aviso flotante) o con una lista de errores. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-sm text-danger">
      {children}
    </div>
  );
}
