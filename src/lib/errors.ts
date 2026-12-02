import type { PostgrestError } from '@supabase/supabase-js';

// Errores que lanzan nuestros triggers con `raise exception`: el mensaje ya está en español.
const RAISED_BY_APP = 'P0001';

// Por nombre de restricción: Postgres lo incluye en el texto del error.
const CONSTRAINT_MESSAGES: Record<string, string> = {
  bookings_valid_range: 'La reserva debe durar entre 15 minutos y 12 horas.',
  rooms_company_id_name_key: 'Ya existe una sala con ese nombre.',
};

// Por código SQLSTATE, cuando no hay un mensaje más específico.
const CODE_MESSAGES: Record<string, string> = {
  '23P01': 'La sala ya está ocupada en ese horario.', // exclusion_violation: bookings_no_overlap
  '23503': 'La sala seleccionada no pertenece a la empresa.', // foreign_key_violation: FK compuestas por empresa
  '23505': 'Ya existe un registro con esos datos.', // unique_violation
  '23514': 'Uno o más datos no cumplen las reglas.', // check_violation
  '42501': 'Permiso insuficiente para realizar esta acción.', // insufficient_privilege: GRANT o RLS
};

const FALLBACK_MESSAGE = 'No se pudieron guardar los cambios.';

/** Traduce un error de Supabase a un mensaje para el usuario, sin exponer detalles internos. */
export function toUserMessage(error: Pick<PostgrestError, 'code' | 'message'>): string {
  if (error.code === RAISED_BY_APP) return error.message;

  const constraint = Object.keys(CONSTRAINT_MESSAGES).find((name) => error.message.includes(name));
  if (constraint) return CONSTRAINT_MESSAGES[constraint];

  const message = CODE_MESSAGES[error.code];
  if (message) return message;

  // Error no previsto: se registra en el servidor y el usuario ve un mensaje genérico.
  console.error('Error de base no traducido', error);
  return FALLBACK_MESSAGE;
}
