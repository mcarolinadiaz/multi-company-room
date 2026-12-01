'use client';

import type { SelectHTMLAttributes } from 'react';
import { FieldShell } from './field-shell';
import { useFieldValidation } from './use-field-validation';

export type SelectOption = { value: string; label: string };

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'onInvalid' | 'onChange'> & {
  label: string;
  name: string;
  options: readonly SelectOption[];
  /** Primera opción vacía; con `required`, obliga a elegir una. */
  placeholder: string;
};

/** Etiqueta + selector + mensaje de error, con la misma validación y estilo que Field. */
export function SelectField({ label, name, options, placeholder, defaultValue, ...selectProps }: SelectFieldProps) {
  const { error, errorId, controlProps, handleInvalid, revalidate } = useFieldValidation();

  return (
    <FieldShell label={label} controlId={controlProps.id} error={error} errorId={errorId}>
      {/*
        Después de una Server Action, React resetea el formulario. Un input toma su nuevo defaultValue,
        pero un select solo lo aplica al montarse: la key lo vuelve a montar cuando cambia el valor inicial
        (por ejemplo, la sala que se había elegido y volvió con el error).
      */}
      <select
        key={String(defaultValue ?? '')}
        name={name}
        defaultValue={defaultValue}
        className="input"
        onInvalid={handleInvalid}
        onChange={(event) => revalidate(event.currentTarget)}
        {...controlProps}
        {...selectProps}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
