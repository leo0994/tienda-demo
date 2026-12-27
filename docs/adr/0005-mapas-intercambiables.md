# ADR-0005: Proveedor de mapas intercambiable; OpenStreetMap en la demo

- **Estado:** Aceptada
- **Fecha:** 2026-12-26

## Contexto

La tienda usa un mapa en tres lugares: el cliente marca su ubicación, el servidor calcula el envío por distancia de manejo y el repartidor abre la ruta. Google Maps es lo más preciso para Costa Rica, pero pide una cuenta de facturación. La demo debe usar servicios gratuitos en lo posible.

## Opciones consideradas

1. **Google Maps en todo:** igual al producto real; pide facturación activa y topes de uso.
2. **OpenStreetMap en todo:** gratis y sin tarjeta; buscador de direcciones y rutas menos precisos.
3. **Proveedor intercambiable:** una interfaz propia (`buscarDireccion`, `mostrarMapa`, `distanciaDeManejo`) con una implementación por proveedor.

## Decisión

**Proveedor intercambiable.** La demo usa OpenStreetMap: Leaflet con mosaicos de OSM para el mapa, un servicio de geocodificación compatible con OSM para el buscador y un servicio de rutas gratuito para la distancia, llamado desde una Cloud Function. Una instalación real puede elegir Google Maps con una variable de configuración.

## Actualización (2026-12-26): distancia aproximada

Mientras no haya un servicio de rutas, `crearPedido` calcula la distancia en línea recta (haversine) y la multiplica por **1.3**, un factor que aproxima el recorrido por calles. El cálculo está en `functions/src/negocio/pedido.ts`, marcado como `PENDIENTE`, y es el único lugar que hay que cambiar.

## Consecuencias

- La demo no necesita facturación de Google Maps.
- Los servicios gratuitos de OSM tienen políticas de uso (límite de peticiones por segundo, identificar la aplicación, atribución "© OpenStreetMap"): hay que respetarlas, con caché de resultados y búsqueda con espera entre teclas.
- Los botones "Abrir en Waze" y "Abrir en Google Maps" del repartidor son enlaces con coordenadas: funcionan con cualquier proveedor.
- Hay que probar cada implementación contra la misma interfaz.
