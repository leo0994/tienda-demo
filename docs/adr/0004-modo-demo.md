# ADR-0004: Modo demo con selector de app y datos aislados por visitante

- **Estado:** Aceptada
- **Fecha:** 2026-12-26

## Contexto

La demo se publica en `demo-tienda.leobarrantes.dev` para mostrar el producto completo: la tienda de los clientes, el panel de administración y la vista del repartidor. Cualquier visitante tiene que poder probar las tres apps sin crear una cuenta, y nadie tiene que poder arruinar la demo para el siguiente (por ejemplo, borrando productos o escribiendo algo ofensivo en un banner).

## Decisión

### Entrada

- La raíz del subdominio es una **portada del producto**: qué es, las tres apps, el stack y el autor, con el botón **Ver demo**.
- La portada tiene un botón **Ver demo** que abre un modal con tres tarjetas: **Cliente**, **Administración** y **Repartidor**.
- Al elegir una, el visitante entra con **Firebase Auth anónimo**, y una Cloud Function (`asignarRolDemo`) le pone ese rol como custom claim.
- Una franja fija arriba dice _"Demo · Estás viendo: <app> · Cambiar"_ y permite saltar entre las tres apps.
- Todo esto existe solo si `config/tienda.modoDemo == true`. En la instalación de un comercio real no hay modal ni login anónimo: solo Google.

### Datos de la demo

- Tienda ficticia: **Pulpería El Tico**, mini súper y licorera (módulo `vendeAlcohol` activado). Marcas de productos inventadas.
- La **burbuja** de un visitante (sus pedidos y sus cambios como admin) se comparte entre las pestañas del mismo navegador, para poder ver un pedido llegar en vivo al panel en otra pestaña. La sesión anónima se guarda en el navegador; la burbuja se borra tras **2 horas sin actividad** (limpieza programada) o con el botón **Reiniciar demo** de la franja.
- **Asignación automática:** en la demo, cada pedido se asigna solo a una moto al confirmarse, para acortar el recorrido; el visitante que entra como Repartidor es esa moto. En una instalación real la asignación sigue siendo manual (`config/tienda.asignacionAutomatica`).
- **Selector de temas:** la franja de demo permite previsualizar cualquier tema de temporada en claro u oscuro, sin cambiar el tema activo por fecha. Es solo visual y no toca datos.
- **Catálogo de ejemplo:** unos 100 productos con marcas inventadas, en español e inglés. Mientras no haya fotos definitivas, cada producto usa una **imagen provisional generada** (color de su sección, ícono y nombre), y el campo de foto se reemplaza después.
- **Avisos:** sonido en el panel al entrar un pedido, como en la versión real.
- **Modo claro u oscuro:** sigue la preferencia del dispositivo, con interruptor.
- **SINPE simulado:** el cliente toca "Usar comprobante de ejemplo", que adjunta una imagen ficticia. En la demo no se suben fotos de visitantes a Cloudinary.

### Protección de los datos

1. **Reinicio programado:** una función con Cloud Scheduler vuelve a cargar los datos de ejemplo cada noche.
2. **Datos base bloqueados:** en modo demo, las reglas de seguridad no permiten cambiar `config/tienda` (nombre, logo, colores, contacto) ni borrar los productos y secciones de ejemplo.
3. **Pedidos aislados por visitante:** cada pedido guarda `demoSesion: <uid>`. En modo demo, el admin y el repartidor solo ven los pedidos de su propia sesión, además de algunos pedidos de ejemplo de solo lectura. Así un visitante puede hacer el recorrido completo (pedir, confirmar, entregar) con sus propios datos, sin ver los de nadie más.

### Ediciones del admin: burbuja personal

Los cambios que hace un visitante como admin (productos, banners, secciones, temas, promociones) se guardan en `demoSesiones/{uid}/…` y se **mezclan con los datos base solo para ese visitante**: él los ve en la tienda, en el panel y en la vista del repartidor; nadie más los ve.

Opción descartada: formularios simulados que no guardan. Era más simple, pero no deja ver el efecto real de administrar la tienda.

### Sitio estático

Para la demo, Astro genera **páginas estáticas**: los datos se leen desde el navegador con el SDK de Firebase y toda escritura con reglas de negocio pasa por Cloud Functions. Así todo vive en Firebase Hosting, sin Cloud Run.

## Actualización (2026-12-26): una sesión para las 3 apps

Al implementarlo, apareció un problema: la sesión anónima se comparte entre pestañas, pero un usuario de Firebase tiene **un solo** juego de claims. Si `asignarRolDemo` pusiera `rol: 'admin'` al entrar al panel, la pestaña de la tienda dejaría de ser "cliente".

Por eso `asignarRolDemo` pone solo `demo: true`. En la demo, cada visitante juega los tres papeles con la misma sesión. Las reglas le dejan leer **todos los pedidos de su burbuja** (`demoSesion == uid`) y nada más, y las Functions de admin y repartidor revisan lo mismo antes de cambiar un pedido. Así, el pedido que hace como cliente le llega al panel y a la moto, igual que en la tienda real.

**Stock en la demo:** las acciones del visitante no descuentan el inventario base. Si lo hicieran, unos pocos visitantes dejarían la tienda de ejemplo sin productos hasta el reinicio nocturno. En una instalación real, el stock se descuenta al confirmar, en una transacción.

## Consecuencias

- El visitante prueba las tres apps en segundos, sin registrarse, y ve el efecto real de sus cambios.
- Hay que construir una capa que mezcle los datos base con los de la burbuja al leer el catálogo, el contenido y los temas; conviene que sea un solo módulo bien probado.
- Un error o un abuso dura como máximo hasta el siguiente reinicio, y nunca afecta la configuración de la tienda.
- Las reglas de seguridad tienen que considerar `modoDemo` y `demoSesion`; hay que cubrirlas con pruebas de reglas.
- Cloud Functions y Cloud Scheduler requieren el plan Blaze: se configura una alerta de presupuesto desde el primer día.
- Al pasar a un comercio real, se apaga `modoDemo` y no se necesita tocar código.
