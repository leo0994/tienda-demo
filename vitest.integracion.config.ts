import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Pruebas de punta a punta contra los emuladores. Corren dentro de
// `firebase emulators:exec` (ver el script test:integracion).
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/integracion/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 30_000 },
});
