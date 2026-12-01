'use client';

import { useActionState, type ReactNode } from 'react';
import { Field } from '@/components/ui/field';
import { ErrorAlert } from '@/components/ui/alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { INITIAL_FORM_STATE } from '@/lib/form';
import { signIn } from './actions';
import { LOGIN_FIELDS } from './constants';

/** Card de login. `children` es el encabezado, que la página arma en el servidor. */
export function LoginForm({ children }: { children: ReactNode }) {
  const [state, formAction] = useActionState(signIn, INITIAL_FORM_STATE);

  return (
    <div className="relative w-full max-w-sm">
      {/* Fuera del flujo: el error aparece arriba de la card sin desplazarla. */}
      {state.error && (
        <div className="absolute inset-x-0 bottom-full mb-4">
          <ErrorAlert>{state.error}</ErrorAlert>
        </div>
      )}
      <section className="card">
        {children}
        <form action={formAction} className="flex flex-col gap-4">
          <Field
            label="Correo"
            name={LOGIN_FIELDS.email}
            type="email"
            autoComplete="email"
            defaultValue={state.values?.[LOGIN_FIELDS.email]}
            required
          />
          <Field
            label="Contraseña"
            name={LOGIN_FIELDS.password}
            type="password"
            autoComplete="current-password"
            required
          />
          <SubmitButton label="Ingresar" pendingLabel="Ingresando…" />
        </form>
      </section>
    </div>
  );
}
