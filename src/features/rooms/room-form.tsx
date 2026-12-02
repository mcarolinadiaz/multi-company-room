'use client';

import { useActionState } from 'react';
import { Field } from '@/components/ui/field';
import { InlineSubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import { createRoom } from './actions';
import { ROOM_FIELDS, ROOM_LIMITS } from './schema';

const createRoomWithToast = withToast(createRoom);

/** Alta de una sala. */
export function RoomForm() {
  const [state, formAction] = useActionState(createRoomWithToast, INITIAL_FORM_STATE);

  return (
    <form action={formAction} className="form-row">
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
      <InlineSubmitButton label="Crear sala" pendingLabel="Creando…" />
    </form>
  );
}
