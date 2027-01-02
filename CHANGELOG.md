# Changelog

Todos los cambios importantes de este proyecto se registran aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Cambiado

- Fútbol tiene su propio estadio en 3D: la ola recorre la gradería, el equipo toca y cae el gol, con reflectores, banderas y papelitos. El mapa del pie va de noche.
- El mapa de Costa Rica ahora tiene ciudades con edificios y lugares que se reconocen: Estadio Nacional, Teatro Nacional, Basílica de los Ángeles, faro de Puntarenas, puerto de Limón, iglesia de Liberia, puente de Monteverde, catarata de La Fortuna, esferas del Diquís y Tortuguero.
- Año Nuevo tiene fondo propio: San José de noche reflejado en el agua, con fuegos artificiales y globos con el año. El mapa va de noche y los fuegos salen de los pueblos.
- El último día, la cuenta regresiva muestra segundos. A medianoche celebra y saluda con el año nuevo.
- El banner sobre el pie es ahora Costa Rica en relieve 3D: dos motos salen de la pulpería y llevan pedidos por los caminos a siete pueblos, con el mar alrededor. Tiene versión de día y de noche.
- Los 104 productos de ejemplo tienen foto 3D propia, con envase y etiqueta de cada marca, sobre un telón del color de su sección. Un reflejo recorre el envase y el producto se asienta al aparecer (ADR-0011).
- Los personajes de los temas pasan de dibujos planos a renders 3D, más grandes: arañas que mueven las patas, murciélagos y palomas que aletean, banderas que ondean, el balón que gira. En ofertas, tres se paran sobre las tarjetas.
- Cada sección muestra una vitrina con tres de sus productos.
- Cada parte de la tienda tiene su propia animación y cada tema su propio elenco, sin repetir dibujos: guirnalda sobre las secciones, personajes que se asoman detrás de los productos, puñados que saltan en las ofertas, brotes en los últimos agregados y vuelo sobre la calle del pie.
- Las páginas de sección llevan su color y lo suyo en movimiento: hielo y limón en licores, uvas en vinos, chapas en cervezas.
- Más color: base terracota, turquesa y dorado, fondos con el tono de cada tema, un color por sección, franja de ofertas y pie a todo color. En el panel, un color por cifra.
- Movimiento en toda la tienda: algo del tema flota detrás del contenido (nieve, corazones, papelillos, burbujas…) sin pasar por los textos; los envases brillan, burbujean o sueltan vapor; la moto recorre los pasos y pasa por la calle del pie.
- Las animaciones corren siempre: se quitó el botón de pausa. Quien pidió "reducir movimiento" en su sistema ve todo quieto.
- Portada nueva: la tienda en vivo con productos y precios reales, los 12 temas en miniatura para probarlos ahí mismo y cada app con un pedazo de su pantalla.
- Rediseño minimalista de toda la app: encabezado de dos filas (antes cinco franjas), paleta neutra con el dorado como acento, títulos sin mayúsculas, tarjetas sin caja y un botón redondo para agregar.
- Mejor uso del espacio: 5 productos por fila sin huecos, 7 secciones a lo ancho, pasos en una sola franja y filas que se deslizan en el celular.
- El encabezado, el menú y el pie siguen el modo claro u oscuro.
- Ilustraciones nuevas de los productos: envases sobre fondo neutro, con botella, lata o bolsa según el producto. Las ofertas muestran el porcentaje de descuento.
- El tema Fútbol se activa solo el día antes y el día de cada partido (`src/datos/partidos.ts`) y el banner anuncia cuál es.

### Corregido

- Los temas se siguen activando solos por décadas sin volver a publicar: las fechas venían resueltas solo hasta 2030. El fútbol vuelve cada año aunque no se carguen los partidos, y el panel y el año del pie se calculan al abrir la página.
- La cuenta de Año Nuevo se quedaba en cero el 1 de enero y el 2 empezaba a contar para el año siguiente.
- La moto de los pasos ensanchaba la página en computadora.
- En el celular, la lista de productos del panel ya no empuja la página hacia un lado.
- En el celular, las tarjetas de pago, seguimiento y detalle del pedido ya no se salen de la pantalla.
- La demo ya no falla al pedir si el servidor no responde: cotizar, pedir, administrar y entregar funcionan dentro del navegador con las mismas reglas (ADR-0010).
- En el celular, el encabezado de la tienda vuelve a quedar en una fila: menú, marca y carrito.

### Agregado

- Los objetos de los banners ahora se mueven: copas que brindan, bola que rebota, rueda de carreta y % que giran, lámparas y bolas del árbol que se mecen, mariposa, ramo al viento, llamas que bailan y palomas. La cámara se desliza con profundidad y la zona del texto queda quieta.
- Banners de video en bucle para los 12 temas, producidos con Blender (`scripts/videos`), con imagen de respaldo y versión para celular. Solo se descarga el del tema activo (ADR-0009).
- Cinco temas nuevos: Año Nuevo, Semana Santa, Verano, Fútbol y Black Friday.
- Registro de temas en `src/temas`: un archivo por tema con fechas, colores, letra, formas, ícono, textos y colección de productos.
- El tema se elige con la fecha de Costa Rica y calcula solo las fechas que cambian (Semana Santa, Día del Padre, Black Friday).
- Banner de cada tema unido de lado a lado: el paisaje cruza todo el fondo, una guirnalda pasa por arriba y algo se mueve por debajo del texto (trencito en Navidad, cerca con gato y mano en Halloween, desfile de faroles en Fiestas patrias, rosal con pajaritos en Amor y amistad).
- Día de la Madre con más vida: cada flor se mece a su ritmo, un colibrí visita los ramos, tres mariposas, y una corona de flores que se abre en ola alrededor del arco.
- Día del Padre con estilo nuevo: parrillada al atardecer, colores petróleo y mostaza, letra Alfa Slab One, cinta retro y tarjetas a juego.
- Escenas redibujadas con volumen y luz: árbol de ramas con nieve, cabaña, aurora y montañas en Navidad; casa embrujada con torre y bosque en Halloween; volcán, valle y rueda de carreta en Fiestas patrias; corazón, globos y rosas en Amor y amistad; ramos distintos de rosas, tulipanes y lavanda en el Día de la Madre.
- La escena de cada tema ocupa todo el banner y se repite cada 12 s sin corte (el final es igual al inicio). Detrás del texto no se anima nada: las partículas se borran donde hay letras y lo demás rodea al texto, los títulos solo se animan al entrar, y en el celular la escena va arriba del texto.
- Al cambiar de tema o de modo claro a oscuro, los colores entran con un círculo que se abre, sin recargar la página.
- Paletas de los temas rediseñadas en OKLCH: fondos teñidos con el tono de cada tema, segundo acento, cielo en degradado para el banner y luz ambiente en la página. Una prueba revisa el contraste WCAG AA de todas; guía en `docs/guias/paletas.md`.
- Panel → Temas: editor de los textos de cada tema (barra, título, subtítulo y botón, en español e inglés) con vista previa en vivo con la letra y los colores del tema; en la demo los cambios se ven en la tienda al instante. Las muestras de color usan las paletas reales.
- Escenas animadas para cada tema (ADR-0008): nieve con profundidad y trineo en Navidad; casa embrujada, murciélagos, fantasma y relámpagos en Halloween; fuegos artificiales y bandera ondeando en Fiestas patrias; brindis, Cupido y corazones en Amor y amistad; flores que florecen y mariposas en el Día de la Madre; botella que sirve el trago en el Día del Padre. Se pausan fuera de pantalla y respetan "reducir movimiento".
- Temas de temporada según los wireframes: paletas claro y oscuro, franja decorativa, barra de promos, banner con su tipografía e ilustración animada (nieve, murciélagos, faroles, corazones, flores), cuenta regresiva y una sección especial con productos reales.
- Animaciones: transiciones entre páginas, aparecer al hacer scroll, bolita que vuela al carrito, ventanas animadas; todo respeta "reducir movimiento".
- Repartidor: nombre y moto en el encabezado y aviso animado al marcar una entrega.
- App del repartidor igual a los wireframes: moto y estado arriba, entrega actual con mini mapa, Waze, Maps y Llamar, lista de siguientes y la hoja "No se pudo entregar" con la regla configurable para pedidos con licor sin cédula (`config.entregas.sinCedula`).
- Acción `entregarSinAlcohol` en la máquina de estados: entrega solo lo que no es alcohol.
- Pantalla de acceso denegado en el panel y en la app del repartidor para cuentas sin rol (tienda real).
- Capturas de la tienda y del panel en el README.
- Pruebas de punta a punta con Playwright (computadora y celular) en CI.
- Panel → Productos: descargar el catálogo en CSV e importar un CSV con vista previa (nuevos, actualizados y con errores) que solo guarda al confirmar.
- Tienda: menú del celular, Todos los productos, Mi cuenta (mis pedidos y volver a pedir), Iniciar sesión con Google, y los estados especiales: pago rechazado (subir otro comprobante, pagar al recibir o cancelar), pedido cancelado o no entregado, entregas pausadas, búsqueda sin resultados y fuera de cobertura.
- Function `accionCliente` para que el cliente cancele un pedido pendiente o resuelva un pago rechazado.
- Panel → formulario completo de producto (textos en los dos idiomas, marca, secciones y presentaciones nuevas con código interno), Contenido, Temas y promos, Crear promoción y Anuncios.
- Temas nuevos: Amor y amistad, Día de la Madre y Día del Padre.
- El banner del inicio es un carrusel de diapositivas y su contenido, igual que el orden de los bloques, sale de `src/datos/contenido.ts`.
- Panel → Secciones (ordenar, renombrar en los dos idiomas, ocultar, mostrar en el inicio, mayoría de edad; en la demo se refleja en el menú del visitante), Entregas y tarifas (mapa con el radio de cobertura) y Usuarios y roles (Function `asignarRol`). En la demo, la configuración se ve pero no se guarda.
- Panel con menú lateral (computadora) y barra inferior (celular). Pedidos en tabla con filtros y cifras del día; detalle del pedido con mapa, comprobante para ampliar, notas internas, historial e imprimir; resumen de ventas por día, semana o mes con exportación a CSV.
- Panel → Productos: cambiar precios y ofertas, marcar agotado, destacar u ocultar. En la demo, los cambios quedan en la burbuja del visitante y se ven en su tienda, su carrito y sus pedidos.
- Temas de temporada (Navidad, Halloween, Fiestas patrias) que se activan por fecha, con ilustraciones y botones propios; el color de marca no cambia.
- Selector de temas y botón **Reiniciar demo** en la franja de la demo.
- Páginas Nosotros, Entregas, Términos y Privacidad, en los dos idiomas; las tarifas salen de la configuración.
- La tienda se puede instalar en el celular (PWA) y abre sin conexión las páginas ya visitadas.
- Panel de pedidos en tiempo real con aviso sonoro: revisar el SINPE, confirmar, preparar, enviar, entregar o cancelar.
- App del repartidor: entregas asignadas, monto a cobrar, rutas en Waze o Google Maps, en camino, entregado (con cédula si lleva alcohol) y "no se pudo entregar" con motivo.
- Function `cambiarEstadoPedido` con la máquina de estados del pedido: el stock se descuenta al confirmar y se devuelve al cancelar; asignación automática de moto en la demo.
- Sesión de la demo: Ver demo inicia una sesión anónima y `asignarRolDemo` la marca como demo.
- Checkout con mapa de OpenStreetMap (pin arrastrable, buscador, usar mi ubicación), SINPE con comprobante de ejemplo, datáfono o pago en tienda.
- Functions `cotizarEnvio` y `crearPedido`: precios, envío, cobertura, compra mínima y stock calculados en el servidor.
- Página del pedido con el estado en tiempo real.
- Reinicio nocturno de los datos de ejemplo y limpieza de burbujas tras 2 horas sin actividad.
- Tienda del cliente en `/es/tienda/` y `/en/tienda/`: inicio, secciones con filtros y orden, ficha de producto con presentaciones, buscador y carrito guardado en el navegador.
- Verificación de mayoría de edad, imágenes provisionales generadas por sección y botón de WhatsApp.
- Modelo de datos de Firestore (ADR-0007): configuración, secciones, productos con presentaciones e inventario por sucursal.
- Unos 100 productos de ejemplo con marcas inventadas, en español e inglés, y `npm run semilla` para cargarlos en el emulador.
- Reglas de seguridad de Firestore con sus pruebas: catálogo de lectura pública, pedidos e inventario solo por Functions, burbuja de la demo por visitante.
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
