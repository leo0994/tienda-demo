import { defineConfig } from 'vitest/config';

// Configuración aparte para las pruebas de reglas: corren dentro de
// `firebase emulators:exec`, que levanta el emulador de Firestore.
export default defineConfig({
  test: { include: ['tests/reglas/**/*.test.ts'], testTimeout: 15_000 },
});
