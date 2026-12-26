# Changelog

Todos los cambios importantes de este proyecto se registran aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Agregado

- Sistema de diseño: Barlow y Barlow Condensed servidas desde el sitio, tokens de color, espaciado y radios, modo claro y oscuro con interruptor, y componentes base (botón, tarjeta, insignia, íconos, logo).
- Portada con el estilo de los wireframes: encabezado negro, hero, las 3 apps, pasos de un pedido, secciones y pie de 4 columnas.
- Modal **Ver demo** para elegir entre Cliente, Administración y Repartidor, con páginas provisionales para cada app.
- Dominio propio: `demo-tienda.leobarrantes.dev`.
- Publicación automática en Firebase Hosting: vista previa en cada pull request y producción en cada merge a `main`.
- Proyecto de Astro 7 con TypeScript estricto, Preact e i18n (`/es/` y `/en/`).
- Configuración de Firebase: Hosting, Firestore (reglas cerradas por defecto), Functions con `salud` y Emulator Suite.
- ESLint, Prettier, Vitest, `commitlint` y `husky`.
- Documentación inicial: README, guía de contribución, guía de commits y flujo de trabajo.
- Plantillas de issues (funcionalidad, error, tarea) y de pull request.
- Registro de decisiones de arquitectura (ADR 0001 a 0006).
- Alcance del producto y contexto para agentes de IA (`CLAUDE.md`, `AGENTS.md`).
