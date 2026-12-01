import { toast } from 'sonner';
import type { FormState } from './form';

type FormAction = (state: FormState, formData: FormData) => Promise<FormState>;

// Los errores duran más que el éxito (4 s por defecto) para dar tiempo a leerlos; con el mouse encima no se cierran.
const ERROR_DURATION_MS = 8000;

/**
 * Envuelve una Server Action para mostrar su resultado como aviso flotante (arriba a la derecha).
 * Al enviar se cierran los avisos anteriores: un error viejo no sigue en pantalla si el nuevo intento sale bien.
 * El id evita apilar el mismo mensaje si se envía varias veces seguidas.
 */
export function withToast(action: FormAction): FormAction {
  return async (state, formData) => {
    toast.dismiss();
    const result = await action(state, formData);
    if (result.error) toast.error(result.error, { id: result.error, duration: ERROR_DURATION_MS });
    else if (result.success) toast.success(result.success, { id: result.success });
    return result;
  };
}
