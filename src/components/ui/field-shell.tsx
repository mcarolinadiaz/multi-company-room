import type { ReactNode } from 'react';

type FieldShellProps = {
  label: string;
  controlId: string;
  /** Mensaje debajo del control; los campos sin validación propia (como DateField) no lo pasan. */
  error?: string;
  errorId?: string;
  children: ReactNode;
};

/** Etiqueta + control + mensaje de error: la estructura común de Field y SelectField. */
export function FieldShell({ label, controlId, error, errorId, children }: FieldShellProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {/* leading-5 fija el alto de la etiqueta: los botones de una fila de campos se alinean con los controles. */}
      <label htmlFor={controlId} className="text-[13px] leading-5 font-medium text-ink/80">
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
