'use client';

import { useActionState } from 'react';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { withToast } from '@/lib/form-toast';
import { signIn } from './actions';
import { LOGIN_FIELDS } from './constants';

// Los errores del login salen como aviso flotante, igual que en el resto de la app.
const signInWithToast = withToast(signIn);

export function LoginForm() {
  const [state, formAction] = useActionState(signInWithToast, INITIAL_FORM_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field
        label="Correo"
        name={LOGIN_FIELDS.email}
        type="email"
        autoComplete="email"
        defaultValue={state.values?.[LOGIN_FIELDS.email]}
        required
      />
      <Field label="Contraseña" name={LOGIN_FIELDS.password} type="password" autoComplete="current-password" required />
      <SubmitButton label="Ingresar" pendingLabel="Ingresando…" />
    </form>
  );
}
