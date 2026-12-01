'use client';

import { useId, type ReactNode } from 'react';

type DialogProps = {
  title: string;
  /** Se llama al cerrar con Escape; el que lo abrió lo saca de la página. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * Modal con <dialog> nativo: se abre al montarse, deja el foco adentro y cierra con Escape sin código extra.
 * El fondo queda desenfocado, como en el mockup. Se monta solo cuando hace falta y se desmonta al cerrar.
 */
export function Dialog({ title, onClose, children }: DialogProps) {
  const titleId = useId();

  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onClose={onClose}
      aria-labelledby={titleId}
      // text-left y whitespace-normal: el modal puede estar dentro de una celda de tabla (sin saltos de línea,
      // alineada a la derecha) y heredaría esos estilos.
      className="card m-auto w-[min(32rem,calc(100%-2rem))] text-left whitespace-normal text-ink shadow-xl shadow-ink/10 backdrop:bg-canvas/35 backdrop:backdrop-blur-[6px]"
    >
      <h2 id={titleId} className="mb-4 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

/** Botones al pie de un modal: el secundario a la izquierda del principal. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="col-span-full mt-2 flex justify-end gap-2">{children}</div>;
}
