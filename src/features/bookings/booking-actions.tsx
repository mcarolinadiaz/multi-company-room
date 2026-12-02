'use client';

import { useActionState, useMemo, useState } from 'react';
import { Dialog, DialogActions } from '@/components/ui/dialog';
import { FormAlert } from '@/components/ui/form-alert';
import { Icon } from '@/components/ui/icon';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import type { Room } from '@/features/rooms/queries';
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
  rooms: readonly Room[];
  minDate: string;
};

// Botones cuadrados solo con ícono: el texto va en aria-label (lectores de pantalla) y title (al pasar el mouse).
const ROW_BUTTON_CLASSES = 'btn size-8 p-0';

/** Botones de una reserva activa. El modal se crea al tocar el botón, no uno oculto por fila. */
export function BookingActions({ booking, rooms, minDate }: BookingActionsProps) {
  const [open, setOpen] = useState<'edit' | 'cancel' | null>(null);
  const close = () => setOpen(null);

  return (
    // -my-1.5: los botones (32 px) ocupan el alto de una línea de texto (20 px) y se extienden sobre el padding
    // de la celda. Así la fila mide lo mismo con botones o sin ellos (finalizadas y canceladas).
    <div className="-my-1.5 flex justify-end gap-2">
      <button
        type="button"
        className={ROW_BUTTON_CLASSES}
        onClick={() => setOpen('edit')}
        aria-label="Modificar reserva"
        title="Modificar"
      >
        <Icon name="pencil" size={16} />
      </button>
      <button
        type="button"
        className={`${ROW_BUTTON_CLASSES} text-danger`}
        onClick={() => setOpen('cancel')}
        aria-label="Cancelar reserva"
        title="Cancelar"
      >
        <Icon name="close" size={16} />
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
