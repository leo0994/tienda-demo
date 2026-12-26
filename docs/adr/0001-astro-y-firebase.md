# ADR-0001: Astro + Firebase como base

- **Estado:** Aceptada
- **Fecha:** 2026-10-09

## Contexto

La tienda necesita cargar rápido en celulares con datos móviles, aparecer bien en Google, tener partes muy interactivas (carrito, mapa, panel de administración, pedidos en tiempo real) y no requerir que alguien mantenga un servidor. Una futura app Android tiene que poder usar los mismos datos.

## Opciones consideradas

1. **Angular + Firebase**: stack conocido; tiempo real y login con Google casi listos. En contra: más JavaScript en cada página del catálogo.
2. **Angular + .NET Web API + PostgreSQL**: modelo relacional ideal para inventario y control total. En contra: más semanas de trabajo (auth, tiempo real, hosting propios) y un servidor que mantener.
3. **Astro + Firebase**: páginas de catálogo como HTML liviano y lo interactivo como islas. En contra: Astro no integra Angular de forma oficial, así que las islas van en Preact o React.

## Decisión

**Astro + Firebase** (Authentication, Firestore, Cloud Functions), con islas en Preact.

## Consecuencias

- El catálogo carga rápido y se indexa bien.
- Toda la lógica de negocio va en Cloud Functions; la app Android futura la reutiliza sin duplicarla.
- Firestore no trae búsqueda de texto completo: con pocos miles de productos alcanza un índice en el cliente; si crece, se suma Algolia o Typesense.
- Hay que decidir por página qué se genera al compilar y qué en cada visita, para que el precio y el stock no queden viejos en caché.
