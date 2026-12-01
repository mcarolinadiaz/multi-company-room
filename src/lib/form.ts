/** Resultado que una Server Action devuelve al formulario vía useActionState. */
export type FormState = {
  error?: string;
  success?: string;
  /** Lo que se había escrito, para volver a mostrarlo: React 19 vacía el formulario después de cada envío. */
  values?: Record<string, string>;
};

export const INITIAL_FORM_STATE: FormState = {};

export function getText(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Error de un formulario, junto con los valores enviados para que el usuario no los tenga que reescribir.
 * `omit` lista los campos que no se devuelven, como las contraseñas.
 */
export function formError(error: string, formData: FormData, omit: readonly string[] = []): FormState {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    // Los campos que empiezan con $ los agrega Next.js para identificar la Server Action.
    if (typeof value === 'string' && !key.startsWith('$') && !omit.includes(key)) values[key] = value;
  }
  return { error, values };
}
