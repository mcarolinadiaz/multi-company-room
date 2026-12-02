import { toast } from 'sonner';
import type { FormState } from './form';

type FormAction<State extends FormState> = (state: State, formData: FormData) => Promise<State>;

type ToastOptions = {
  /**
   * 'inline': el error no va en un aviso flotante sino que lo muestra el formulario. Se usa dentro de los
   * modales: un <dialog> modal queda por encima de todo y taparía el aviso.
   */
  errors?: 'toast' | 'inline';
  /** Se llama cuando la acción sale bien; por ejemplo, para cerrar el modal. */
  onSuccess?: () => void;
};

// Los errores duran más que el éxito (4 s por defecto) para dar tiempo a leerlos; con el mouse encima no se cierran.
const ERROR_DURATION_MS = 8000;

/**
 * Envuelve una Server Action para mostrar su resultado como aviso flotante (arriba a la derecha).
 * Al enviar se cierran los avisos anteriores: un error viejo no sigue en pantalla si el nuevo intento sale bien.
 * El id evita apilar el mismo mensaje si se envía varias veces seguidas.
 */
export function withToast<State extends FormState>(
  action: FormAction<State>,
  { errors = 'toast', onSuccess }: ToastOptions = {},
): FormAction<State> {
  return async (state, formData) => {
    toast.dismiss();
    const result = await action(state, formData);
    if (result.error && errors === 'toast')
      toast.error(result.error, { id: result.error, duration: ERROR_DURATION_MS });
    if (result.success) {
      toast.success(result.success, { id: result.success });
      onSuccess?.();
    }
    return result;
  };
}
