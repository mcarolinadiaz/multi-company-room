import type { ReactNode } from 'react';

/** Tarjeta con título para un formulario de alta (nueva reserva, nueva sala, carga CSV). */
export function FormCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
