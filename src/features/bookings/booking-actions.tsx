'use client';

import { useActionState, useMemo, useState } from 'react';
import { Dialog, DialogActions } from '@/components/ui/dialog';
import { FormAlert } from '@/components/ui/form-alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import type { RoomOption } from '@/features/rooms/queries';
import { cancelBooking, updateBooking } from './actions';
import { BookingForm } from './booking-form';
import type { BookingFieldName } from './schema';

/** Lo que necesita la fila para modificar o cancelar; las fechas ya vienen en la zona de la empresa. */
export type EditableBooking = {
  id: string;
  roomName: string;
  /** «15/12/2026 · 10:00 - 11:00» */
  summary: string;
  defaults: Record<BookingFieldName, string>;
};

type BookingActionsProps = {
  booking: EditableBooking;
  rooms: readonly RoomOption[];
  minDate: string;
};

const ROW_BUTTON_CLASSES = 'btn h-8 px-3 text-[13px]';

/** Botones de una reserva activa. El modal se crea al tocar el botón, no uno oculto por fila. */
export function BookingActions({ booking, rooms, minDate }: BookingActionsProps) {
  const [open, setOpen] = useState<'edit' | 'cancel' | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="flex justify-end gap-2">
      <button type="button" className={ROW_BUTTON_CLASSES} onClick={() => setOpen('edit')}>
        Modificar
      </button>
      <button type="button" className={`${ROW_BUTTON_CLASSES} text-danger`} onClick={() => setOpen('cancel')}>
        Cancelar
      </button>

      {open === 'edit' && (
        <Dialog title="Modificar reserva" onClose={close}>
          <BookingForm
            action={updateBooking.bind(null, booking.id)}
            rooms={rooms}
            minDate={minDate}
            defaults={booking.defaults}
            submitLabel="Guardar cambios"
            pendingLabel="Guardando…"
            dialog={{ onClose: close }}
          />
        </Dialog>
      )}
      {open === 'cancel' && (
        <Dialog title="¿Cancelar esta reserva?" onClose={close}>
          <CancelBookingForm booking={booking} onClose={close} />
        </Dialog>
      )}
    </div>
  );
}

function CancelBookingForm({ booking, onClose }: { booking: EditableBooking; onClose: () => void }) {
  const action = useMemo(
    () => withToast(cancelBooking.bind(null, booking.id), { errors: 'inline', onSuccess: onClose }),
    [booking.id, onClose],
  );
  const [state, formAction] = useActionState(action, INITIAL_FORM_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="rounded-[10px] border border-line bg-canvas px-4 py-3">
        <p className="font-medium">{booking.roomName}</p>
        <p className="text-sm text-muted">{booking.summary}</p>
      </div>
      <p className="text-sm text-muted">
        La reserva no se borra: queda en el historial como cancelada, con la fecha de hoy, y el horario se libera.
      </p>
      {state.error && <FormAlert>{state.error}</FormAlert>}
      <DialogActions>
        <button type="button" className="btn" onClick={onClose}>
          No, volver
        </button>
        <SubmitButton label="Sí, cancelar" pendingLabel="Cancelando…" variant="danger" />
      </DialogActions>
    </form>
  );
}
