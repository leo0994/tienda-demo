# ADR-0006: Español e inglés desde el inicio, en interfaz y contenido

- **Estado:** Aceptada
- **Fecha:** 2026-12-26

## Contexto

La demo forma parte del portafolio del autor y la van a ver personas de fuera de Costa Rica. Agregar un idioma después obliga a revisar cada pantalla y cada dato.

## Decisión

- **Interfaz:** rutas por idioma con el i18n de Astro (`/es/...`, `/en/...`), textos en archivos de traducción, nunca escritos directo en los componentes. Español por defecto.
- **Contenido:** los textos que escribe el admin (nombres y descripciones de productos, secciones, banners, páginas, promociones) se guardan como `{ es, en }`. Los formularios del panel piden las dos versiones; si falta el inglés, se muestra el español.
- Moneda en colones (₡) en ambos idiomas.

## Consecuencias

- Cada pantalla nueva nace traducida; no hay deuda de traducción.
- Los formularios del admin son más largos.
- Los datos de ejemplo de la demo se preparan en los dos idiomas.
