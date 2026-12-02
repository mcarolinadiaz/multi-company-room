'use client';

import { useActionState, useState } from 'react';
import { FormAlert } from '@/components/ui/form-alert';
import { Icon } from '@/components/ui/icon';
import { SubmitButton } from '@/components/ui/submit-button';
import { withToast } from '@/lib/form-toast';
import { importMembers, type ImportState } from './actions';
import { IMPORT_FILE_FIELD } from './constants';

// Los errores van en el cartel de la tarjeta: un aviso flotante no alcanza para la lista por fila.
const importWithToast = withToast(importMembers, { errors: 'inline' });

const INITIAL_STATE: ImportState = {};

/** Carga masiva por CSV (pantalla Usuarios del mockup). */
export function ImportForm() {
  const [state, formAction] = useActionState(importWithToast, INITIAL_STATE);
  const [fileName, setFileName] = useState('');

  return (
    // React vacía el formulario después de cada envío; onReset limpia también el nombre que se muestra.
    <form action={formAction} onReset={() => setFileName('')} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-[1_1_20rem] cursor-pointer flex-col items-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-field bg-canvas/50 px-4 py-4.5 text-center has-focus-visible:border-accent">
          <span className="text-accent">
            <Icon name="upload" size={26} />
          </span>
          <span className="text-sm font-medium">{fileName || 'Elegir archivo CSV'}</span>
          <span className="text-xs text-muted">{fileName ? 'Elegir otro archivo' : 'Hasta 1000 filas'}</span>
          <input
            type="file"
            name={IMPORT_FILE_FIELD}
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name ?? '')}
          />
        </label>
        <SubmitButton label="Cargar usuarios" pendingLabel="Cargando…" />
      </div>
      {state.error && (
        <FormAlert>
          <p className="font-semibold">{state.error}</p>
          {state.rowErrors && (
            <ul className="mt-1 leading-relaxed">
              {state.rowErrors.map((rowError) => (
                <li key={rowError}>{rowError}</li>
              ))}
            </ul>
          )}
        </FormAlert>
      )}
    </form>
  );
}
