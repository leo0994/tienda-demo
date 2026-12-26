# Alcance del producto

Tienda en línea autoadministrable para comercios de barrio en Costa Rica: mini súper, licorera, panadería y similares. Cada comercio tiene su propia instalación con su marca (ver [ADR-0003](../adr/0003-una-instalacion-por-comercio.md)).

Tres roles: **cliente**, **administrador**, **repartidor**.

## Para los clientes

- Catálogo por **secciones** con buscador, filtros por precio y presentación, ofertas, destacados y una vista con todos los productos agrupados por sección.
- Ficha de producto con fotos, precio, disponibilidad, selector de presentación y "combina con".
- Inicio de sesión con **Google**.
- **Entrega a domicilio o retiro en tienda.** Ubicación exacta en el mapa (buscador de direcciones, pin arrastrable, "usar mi ubicación"); el envío se calcula por distancia real de manejo.
- **Pago** por SINPE Móvil (sube el comprobante), datáfono al recibir, o en la tienda al retirar.
- Estado del pedido en tiempo real.
- Mi cuenta: direcciones guardadas, historial y "volver a pedir".
- Avisos claros cuando algo falla: pago rechazado, pedido cancelado, producto agotado, entregas pausadas, fuera de cobertura.
- Páginas de Nosotros y políticas (términos, privacidad, entregas).
- En español e inglés: interfaz y contenido.
- Botón flotante de WhatsApp y "volver arriba".
- Se instala en el celular como app (PWA).

## Para los repartidores

- Lista de entregas asignadas; la ubicación abre Waze o Google Maps.
- Monto a cobrar y método de pago.
- "En camino", "Entregado" y "No se pudo entregar" con motivo.

## Para la administración

- Pedidos en tiempo real con aviso sonoro, confirmación de pagos SINPE y asignación a una moto.
- Productos con **presentaciones** (cada una con su código de barras, precio, oferta y stock), alerta de stock bajo y "agotado" automático.
- Carga masiva desde Excel o CSV con vista previa.
- Secciones libres: crear, nombrar, ordenar, ocultar, elegir cuáles salen en el inicio.
- Editor de contenido: banners, textos, páginas, horario, WhatsApp y SINPE.
- Temas de temporada que se activan por fechas, en modo claro y oscuro.
- Promociones: porcentaje, monto fijo, 2x1, combo o envío gratis, con fechas, días y horario.
- Anuncios con enlaces a videos de TikTok, Instagram o YouTube.
- Entregas: tarifa base, precio por km, radio máximo, compra mínima, envío gratis desde un monto, pausar entregas.
- Usuarios y roles. Resumen de ventas.
- **Configuración de la tienda**: nombre, logo, color de marca, datos de contacto y módulos activos.

## Módulo "Vende alcohol" (opcional)

Se activa con `vendeAlcohol: true` en la configuración:

- Verificación de mayoría de edad al entrar.
- El repartidor confirma que verificó la cédula al entregar.
- Regla configurable si no hay cédula y el pedido trae licor: entregar solo lo que no es alcohol, o devolver todo.

## Modo demo

- Botón **Ver demo** con un modal para elegir la app: Cliente, Administración o Repartidor (login anónimo, ver [ADR-0004](../adr/0004-modo-demo.md)).
- Franja fija "Demo · Estás viendo: <app> · Cambiar".
- Datos de ejemplo con marcas inventadas; configuración de la tienda bloqueada.
- Cada visitante en su propia burbuja: sus pedidos y sus cambios como admin solo los ve él.
- La burbuja se comparte entre pestañas y se borra tras horas sin actividad o con "Reiniciar demo".
- SINPE con comprobante de ejemplo; mapa con OpenStreetMap.
- Tienda ficticia: Pulpería El Tico.
- Portada del producto en la raíz del subdominio; burbuja borrada tras 2 horas sin actividad.
- Pedidos asignados automáticamente a una moto (en la real es manual y configurable).
- Selector para previsualizar los temas de temporada desde la franja.
- Unos 100 productos de ejemplo, con imágenes provisionales generadas hasta tener fotos definitivas.
- Modo claro u oscuro según el dispositivo.
- Límites estrictos de uso en Google Maps.

## Reglas de negocio

- **Estados del pedido:** Pendiente de confirmación → Confirmado → Preparando → En camino _o_ Listo para retirar → Entregado; o Cancelado.
- **SINPE:** si el comprobante no coincide, el pedido queda apartado un tiempo configurable para subir otro o cambiar a datáfono. Si se cancela un pedido pagado, la tienda devuelve el SINPE.
- **Stock:** se descuenta al confirmar el pedido, en una transacción (dos compras del último producto no sobrevenden).
- **Precios y envío** siempre se recalculan en el servidor.
- **Catálogo:** un producto con varias presentaciones muestra un rango de precio ("Desde ₡ X – ₡ Y"). Un producto puede estar en varias secciones.

## Fuera de alcance (v1)

Pasarela de pago en línea, app Android, seguimiento GPS en vivo de las motos, integración con sistemas de caja y lectores de código de barras, factura electrónica, productos por peso, cupones, programa de puntos, multi-sucursal completo (el modelo guarda `sucursalId` para soportarlo después).

## Calidad

- Menos de 2.5 s de carga en un celular con 4G; Lighthouse 90+ en las cuatro categorías.
- Pruebas contra Firebase Emulator Suite: unitarias, reglas de seguridad, integración y end-to-end en celular y computadora.
