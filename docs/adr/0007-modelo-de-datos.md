# ADR-0007: Modelo de datos en Firestore

- **Estado:** Aceptada
- **Fecha:** 2026-12-26

## Contexto

El catálogo se lee muchísimo (cada visita) y se escribe poco (cuando el admin edita). Firestore cobra por documento leído, y el plan gratuito da 50 000 lecturas al día. Además, la regla de negocio pide que **una presentación = un código de barras** con su propio precio, oferta y stock, y que el stock se guarde por sucursal (`sucursalId`) desde el inicio.

## Opciones consideradas

1. **Presentaciones como subcolección** (`productos/{id}/presentaciones/{cb}`): ordenado, pero mostrar una tarjeta con su rango de precio costaría 1 + N lecturas.
2. **Presentaciones dentro del producto y stock en la misma presentación**: una sola lectura por producto, pero cada venta reescribiría el documento del producto y el cliente vería cuánto stock hay.
3. **Presentaciones dentro del producto y el stock aparte** en `inventario/{sucursalId}__{codigoBarras}`: una lectura por producto en el catálogo; el stock vive en su propia colección, por sucursal, y solo lo ven el admin y las Functions.

## Decisión

La opción 3. El producto guarda sus presentaciones con precio, oferta y un campo `disponible`. Cuando el stock llega a cero, una Function cambia ese campo. El inventario lo escriben solo las Cloud Functions, dentro de una transacción.

## Consecuencias

- El catálogo completo, con unos 100 productos, cuesta unas 100 lecturas. Las ofertas y los rangos de precio salen sin consultas extra.
- El cliente nunca ve cantidades de stock, solo si hay o no.
- `disponible` es un dato derivado: hay que mantenerlo en sincronía desde las Functions que cambian el inventario.
- Los precios son **enteros en colones**, sin decimales, para no tener errores de redondeo.
- Los datos de ejemplo usan códigos con prefijo `200`, el rango que GS1 reserva para uso interno, así que no chocan con productos reales.
