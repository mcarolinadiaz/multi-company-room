import { z } from 'zod';

// Nombres de los campos, compartidos entre el formulario y la Server Action.
export const ROOM_FIELDS = {
  name: 'name',
  capacity: 'capacity',
} as const;

// Iguales a los checks de la tabla rooms: la app avisa antes, la base lo garantiza.
export const ROOM_LIMITS = {
  nameMaxLength: 80,
  minCapacity: 1,
  maxCapacity: 500,
} as const;

/** Validación de una sala nueva. Que el nombre no se repita en la empresa lo controla la base. */
export const roomSchema = z
  .object({
    [ROOM_FIELDS.name]: z
      .string()
      .trim()
      .min(1, { error: 'El nombre es obligatorio.' })
      .max(ROOM_LIMITS.nameMaxLength, { error: `El nombre admite hasta ${ROOM_LIMITS.nameMaxLength} caracteres.` }),
    [ROOM_FIELDS.capacity]: z.coerce
      .number({ error: 'Capacidad inválida.' })
      .int({ error: 'La capacidad debe ser un número entero.' })
      .min(ROOM_LIMITS.minCapacity, { error: `La capacidad mínima es ${ROOM_LIMITS.minCapacity}.` })
      .max(ROOM_LIMITS.maxCapacity, { error: `La capacidad máxima es ${ROOM_LIMITS.maxCapacity}.` }),
  })
  .transform((form) => ({ name: form[ROOM_FIELDS.name], capacity: form[ROOM_FIELDS.capacity] }));
