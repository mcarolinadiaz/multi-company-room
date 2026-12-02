'use client';

import { useFormStatus } from 'react-dom';

const VARIANT_CLASSES = {
  primary: 'btn btn-primary',
  danger: 'btn btn-danger',
} as const;

// Los dos textos ocupan la misma celda de una grilla y uno queda invisible: el botón mide lo que el
// más largo y no cambia de ancho al pasar a «Cargando…» (no mueve lo que tiene al lado).
const LABEL_CLASSES = 'col-start-1 row-start-1';

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  /** danger: para acciones que no se deshacen, como cancelar una reserva. */
  variant?: keyof typeof VARIANT_CLASSES;
};

/** Botón al final de una fila de campos (.form-row): al costado si todo entra en una fila; si no, abajo y centrado. */
export function InlineSubmitButton(props: SubmitButtonProps) {
  return (
    <div className="form-row-submit">
      <SubmitButton {...props} />
    </div>
  );
}

/** Se deshabilita mientras la Server Action corre, para evitar envíos dobles. */
export function SubmitButton({ label, pendingLabel, variant = 'primary' }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={VARIANT_CLASSES[variant]}>
      <span className="grid">
        <span className={`${LABEL_CLASSES} ${pending ? 'invisible' : ''}`}>{label}</span>
        <span className={`${LABEL_CLASSES} ${pending ? '' : 'invisible'}`}>{pendingLabel}</span>
      </span>
    </button>
  );
}
