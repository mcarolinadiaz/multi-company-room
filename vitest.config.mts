import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Pruebas unitarias de la lógica de la app (sin base de datos): npm run test:unit.
// Las de seguridad contra Supabase siguen en tests/ y corren con npm test.
export default defineConfig({
  resolve: {
    // Los imports «@/…» del tsconfig: Vite 8 los resuelve solo, sin plugin.
    tsconfigPaths: true,
    alias: {
      // «server-only» falla fuera de Next a propósito; en las pruebas se usa su versión vacía.
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
