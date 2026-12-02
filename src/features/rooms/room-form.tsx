'use client';

import { useActionState } from 'react';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import { createRoom } from './actions';
import { ROOM_FIELDS, ROOM_LIMITS } from './schema';

const createRoomWithToast = withToast(createRoom);

/** Alta de una sala (pantalla Salas del mockup). */
export function RoomForm() {
  const [state, formAction] = useActionState(createRoomWithToast, INITIAL_FORM_STATE);

  return (
    <form action={formAction} className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] items-start gap-3">
      <Field
        label="Nombre"
        name={ROOM_FIELDS.name}
        placeholder="Sala Amazonas"
        maxLength={ROOM_LIMITS.nameMaxLength}
        defaultValue={state.values?.[ROOM_FIELDS.name]}
        required
      />
      <Field
        label="Capacidad (personas)"
        name={ROOM_FIELDS.capacity}
        type="number"
        min={ROOM_LIMITS.minCapacity}
        max={ROOM_LIMITS.maxCapacity}
        defaultValue={state.values?.[ROOM_FIELDS.capacity]}
        required
      />
      {/* El margen iguala el alto de una etiqueta (leading-5 + gap-1.5): el botón queda alineado con los campos. */}
      <div className="mt-6.5">
        <SubmitButton label="Crear sala" pendingLabel="Creando…" />
      </div>
    </form>
  );
}
