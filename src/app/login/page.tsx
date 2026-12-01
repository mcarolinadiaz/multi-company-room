import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentMember, homeFor } from '@/lib/auth';
import { APP_NAME } from '@/lib/constants';
import { LoginForm } from '@/features/auth/login-form';

export const metadata: Metadata = { title: 'Ingresar' };

export default async function LoginPage() {
  const member = await getCurrentMember();
  if (member) redirect(homeFor(member).href);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <section className="card w-full max-w-sm">
        <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Ingresá con tu cuenta corporativa.</p>
        <LoginForm />
      </section>
    </main>
  );
}
