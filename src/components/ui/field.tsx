'use client';

import { useState, type InputEvent, type InputHTMLAttributes, type SyntheticEvent } from 'react';
import { Icon } from './icon';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
};

/** Traduce el error que detectó el navegador (required, type, min, max) a un mensaje en español. */
function getValidationMessage(input: HTMLInputElement): string {
  const { validity } = input;
  if (validity.valueMissing) return 'Completá este campo.';
  if (validity.typeMismatch && input.type === 'email') return 'Ingresá un correo válido, por ejemplo nombre@empresa.com.';
  if (validity.rangeUnderflow) return `El valor mínimo es ${input.min}.`;
  if (validity.rangeOverflow) return `El valor máximo es ${input.max}.`;
  return 'Revisá este campo.';
}

/**
 * Etiqueta + input + mensaje de error. El id sale del name para asociar el label sin repetirlo.
 * Usa la validación del navegador, pero reemplaza su cartel por un mensaje propio debajo del campo.
 * Si es de tipo password, agrega el botón para mostrar u ocultar lo escrito.
 */
export function Field({ label, name, type, onInvalid, onInput, ...inputProps }: FieldProps) {
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(false);
  const errorId = `${name}-error`;
  const isPassword = type === 'password';

  function handleInvalid(event: SyntheticEvent<HTMLInputElement>) {
    event.preventDefault(); // Oculta el cartel del navegador, que sale en el idioma del sistema.
    const input = event.currentTarget;
    setError(getValidationMessage(input));
    // Al cancelar el cartel, el navegador tampoco enfoca el campo: se enfoca el primero con error.
    if (input.form?.querySelector(':is(input, select, textarea):invalid') === input) input.focus();
    onInvalid?.(event);
  }

  function handleInput(event: InputEvent<HTMLInputElement>) {
    // Solo revalida si ya había un error, para no marcar el campo mientras se escribe por primera vez.
    if (error) {
      const input = event.currentTarget;
      setError(input.validity.valid ? '' : getValidationMessage(input));
    }
    onInput?.(event);
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={name} className="text-[13px] font-medium text-ink/80">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={isPassword && revealed ? 'text' : type}
          className={isPassword ? 'input pr-11' : 'input'}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onInvalid={handleInvalid}
          onInput={handleInput}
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
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
