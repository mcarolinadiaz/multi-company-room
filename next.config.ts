import type { NextConfig } from 'next';

// Sin cacheComponents: todas las páginas dependen de la sesión (cookies),
// así que se renderizan por pedido y no hay contenido estático que cachear.
const nextConfig: NextConfig = {
  // Indicador de Next.js (solo en desarrollo): arriba, para que no tape el usuario del menú.
  devIndicators: { position: 'top-right' },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
