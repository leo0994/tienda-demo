// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://demo-tienda.leobarrantes.dev',
  // Sitio estático: los datos se leen en el navegador y las escrituras
  // con reglas de negocio pasan por Cloud Functions (ver ADR-0004).
  output: 'static',
  integrations: [preact()],
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: {
      prefixDefaultLocale: true, // /es/... y /en/... (ver ADR-0006)
      // La raíz redirige a /es/: src/pages/index.astro en local y
      // firebase.json (redirects) en producción, sin espera.
      redirectToDefaultLocale: false,
    },
  },
});
