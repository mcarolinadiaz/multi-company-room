import type { ReactNode } from 'react';

// Colores de la paleta del mockup. Se suman tonos cuando una pantalla los necesite.
const TONE_CLASSES = {
  success: 'bg-success-soft text-success',
  neutral: 'bg-line text-muted',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent/10 text-accent-strong',
} as const;

export type BadgeTone = keyof typeof TONE_CLASSES;

/** Etiqueta de estado, por ejemplo «Activa» o «Cancelada». */
export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}>
      {children}
    </span>
  );
}
