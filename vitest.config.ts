import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Mismo alias que tsconfig.json: '@/...' apunta a src/
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    // Las pruebas de reglas necesitan el emulador de Firestore: npm run test:reglas
    exclude: ['tests/reglas/**', 'tests/integracion/**', 'tests/e2e/**'],
  },
});
