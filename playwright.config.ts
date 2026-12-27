import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de punta a punta sobre el sitio construido (npm run build).
 * Solo prueban lo que funciona sin servidor: nunca entran a la demo, así
 * que no llaman a Firebase ni tocan datos reales (CLAUDE.md, regla 6).
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4321',
    // En la compu se usa el Chrome instalado; en CI, el de Playwright.
    channel: process.env.CI ? undefined : 'chrome',
  },
  projects: [
    { name: 'computadora', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx astro preview --port 4321 --ignore-lock',
    url: 'http://localhost:4321/es/',
    reuseExistingServer: !process.env.CI,
  },
});
