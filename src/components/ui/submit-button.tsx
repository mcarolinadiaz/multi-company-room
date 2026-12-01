'use client';

import { useFormStatus } from 'react-dom';

const VARIANT_CLASSES = {
  primary: 'btn btn-primary',
  danger: 'btn btn-danger',
} as const;

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  /** danger: para acciones que no se deshacen, como cancelar una reserva. */
  variant?: keyof typeof VARIANT_CLASSES;
};

/** Se deshabilita mientras la Server Action corre, para evitar envíos dobles. */
export function SubmitButton({ label, pendingLabel, variant = 'primary' }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={VARIANT_CLASSES[variant]}>
      {pending ? pendingLabel : label}
    </button>
  );
}
