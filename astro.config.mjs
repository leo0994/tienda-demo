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
      // La raíz la maneja src/pages/index.astro: elige el idioma
      // guardado o el del navegador, y redirige a /es/ o /en/.
      redirectToDefaultLocale: false,
    },
  },
});
