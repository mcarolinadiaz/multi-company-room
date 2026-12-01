'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { FieldShell } from './field-shell';
import { Icon } from './icon';
import { useFieldValidation } from './use-field-validation';

// onInvalid y onInput los maneja la validación del campo.
type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'onInvalid' | 'onInput'> & {
  label: string;
  name: string;
};

/** Etiqueta + input + mensaje de error. Si es de tipo password, agrega el botón para mostrar u ocultar lo escrito. */
export function Field({ label, name, type, ...inputProps }: FieldProps) {
  const { error, errorId, controlProps, handleInvalid, revalidate } = useFieldValidation();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';

  return (
    <FieldShell label={label} controlId={controlProps.id} error={error} errorId={errorId}>
      <div className="relative">
        <input
          name={name}
          type={isPassword && revealed ? 'text' : type}
          className={isPassword ? 'input pr-11' : 'input'}
          onInvalid={handleInvalid}
          onInput={(event) => revalidate(event.currentTarget)}
          {...controlProps}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            title={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center text-muted hover:text-ink"
          >
            <Icon name={revealed ? 'eyeOff' : 'eye'} />
          </button>
        )}
      </div>
    </FieldShell>
  );
}
