'use client';

import { useActionState, useMemo } from 'react';
import { DateField } from '@/components/ui/date-field';
import { DialogActions } from '@/components/ui/dialog';
import { FormAlert } from '@/components/ui/form-alert';
import { SelectField } from '@/components/ui/select-field';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE, type FormState } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import type { RoomOption } from '@/features/rooms/queries';
import { BOOKING_FIELDS, BOOKING_STEP_MINUTES, type BookingFieldName } from './schema';

const pad = (value: number) => String(value).padStart(2, '0');

/** Las horas del día cada 15 minutos (00:00, 00:15, … 23:45): solo se puede elegir una hora válida. */
const TIME_OPTIONS = Array.from({ length: (24 * 60) / BOOKING_STEP_MINUTES }, (_, index) => {
  const minutes = index * BOOKING_STEP_MINUTES;
  const time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  return { value: time, label: time };
});

type BookingFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  rooms: readonly RoomOption[];
  /** Hoy en la zona de la empresa (AAAA-MM-DD): el calendario no deja elegir una fecha anterior. */
  minDate: string;
  submitLabel: string;
  pendingLabel: string;
  /** Valores iniciales; al modificar, los de la reserva. */
  defaults?: Partial<Record<BookingFieldName, string>>;
  /** Dentro de un modal: el error se muestra adentro, hay botón para volver y al guardar se cierra. */
  dialog?: { onClose: () => void };
};

// Fuera de un modal, los campos en fila. En el modal, dos columnas: sala y fecha ocupan el ancho completo.
const LAYOUT_CLASSES = {
  inline: 'grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] items-start gap-3',
  dialog: 'grid grid-cols-2 items-start gap-3 [&>:nth-child(-n+2)]:col-span-2',
} as const;

/** Formulario de reserva: el mismo para crear y para modificar, cambia la acción y los valores iniciales. */
export function BookingForm({ action, rooms, minDate, submitLabel, pendingLabel, defaults, dialog }: BookingFormProps) {
  const onClose = dialog?.onClose;
  const actionWithToast = useMemo(
    () => withToast(action, onClose ? { errors: 'inline', onSuccess: onClose } : {}),
    [action, onClose],
  );
  const [state, formAction] = useActionState(actionWithToast, INITIAL_FORM_STATE);
  // Si hubo error, se vuelve a mostrar lo que se había elegido; si no, los valores iniciales.
  const valueOf = (field: BookingFieldName) => state.values?.[field] ?? defaults?.[field];
  const roomOptions = rooms.map((room) => ({ value: room.id, label: `${room.name} · ${room.capacity} personas` }));

  return (
    <form action={formAction} className={LAYOUT_CLASSES[onClose ? 'dialog' : 'inline']}>
      <SelectField
        label="Sala"
        name={BOOKING_FIELDS.room}
        options={roomOptions}
        placeholder="Seleccionar sala"
        defaultValue={valueOf(BOOKING_FIELDS.room)}
        required
      />
      <DateField label="Fecha" name={BOOKING_FIELDS.date} min={minDate} defaultValue={valueOf(BOOKING_FIELDS.date)} />
      <SelectField
        label="Desde"
        name={BOOKING_FIELDS.start}
        options={TIME_OPTIONS}
        placeholder="Seleccionar hora"
        defaultValue={valueOf(BOOKING_FIELDS.start)}
        required
      />
      <SelectField
        label="Hasta"
        name={BOOKING_FIELDS.end}
        options={TIME_OPTIONS}
        placeholder="Seleccionar hora"
        defaultValue={valueOf(BOOKING_FIELDS.end)}
        required
      />
      {onClose ? (
        <>
          {state.error && (
            <div className="col-span-full">
              <FormAlert>{state.error}</FormAlert>
            </div>
          )}
          <DialogActions>
            <button type="button" className="btn" onClick={onClose}>
              Volver
            </button>
            <SubmitButton label={submitLabel} pendingLabel={pendingLabel} />
          </DialogActions>
        </>
      ) : (
        // El margen iguala el alto de una etiqueta (leading-5 + gap-1.5): el botón queda alineado con los campos.
        <div className="mt-6.5">
          <SubmitButton label={submitLabel} pendingLabel={pendingLabel} />
        </div>
      )}
    </form>
  );
}
