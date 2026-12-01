import type { ReactNode } from 'react';

/** Error de un formulario dentro de un modal, donde los avisos flotantes quedarían tapados. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2 text-sm text-danger">
      {children}
    </p>
  );
}
