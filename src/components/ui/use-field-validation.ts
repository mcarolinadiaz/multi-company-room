import { useId, useState, type SyntheticEvent } from 'react';

type FormControl = HTMLInputElement | HTMLSelectElement;

/** Traduce el error que detectó el navegador (required, type, min, max) a un mensaje en español. */
function getValidationMessage(control: FormControl): string {
  const { validity } = control;
  if (validity.valueMissing) return 'Campo obligatorio.';
  if (control instanceof HTMLInputElement) {
    if (validity.typeMismatch && control.type === 'email') return 'Formato de correo inválido.';
    if (validity.rangeUnderflow) return `El valor mínimo es ${control.min}.`;
    if (validity.rangeOverflow) return `El valor máximo es ${control.max}.`;
  }
  return 'Valor inválido.';
}

/**
 * Validación del navegador con mensajes propios: cancela el cartel nativo (sale en el idioma del sistema)
 * y deja el mensaje en español para mostrarlo debajo del campo. La usan Field y SelectField.
 */
export function useFieldValidation() {
  const [error, setError] = useState('');
  // useId: ids únicos aunque el mismo formulario aparezca dos veces en la página (crear y modificar).
  const id = useId();
  const errorId = `${id}-error`;

  function handleInvalid(event: SyntheticEvent<FormControl>) {
    event.preventDefault();
    const control = event.currentTarget;
    setError(getValidationMessage(control));
    // Al cancelar el cartel, el navegador tampoco enfoca el campo: se enfoca el primero con error.
    if (control.form?.querySelector(':is(input, select, textarea):invalid') === control) control.focus();
  }

  /** Revalida mientras se corrige, solo si ya había un error: no marca el campo al escribir por primera vez. */
  function revalidate(control: FormControl) {
    if (error) setError(control.validity.valid ? '' : getValidationMessage(control));
  }

  const controlProps = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return { error, errorId, controlProps, handleInvalid, revalidate };
}
