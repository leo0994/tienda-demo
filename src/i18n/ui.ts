/**
 * Textos de la interfaz en los dos idiomas (ver ADR-0006).
 * Regla: ningún texto visible se escribe directo en un componente;
 * se agrega aquí con su clave en `es` y en `en`.
 */
export const idiomas = { es: 'Español', en: 'English' } as const;
export type Idioma = keyof typeof idiomas;
export const idiomaPorDefecto: Idioma = 'es';

export const ui = {
  es: {
    'meta.titulo': 'Pulpería El Tico · Demo de tienda en línea',
    'meta.descripcion':
      'Demo de una tienda en línea para comercios de barrio en Costa Rica: catálogo, entregas en moto propia y pagos por SINPE Móvil.',

    'demo.franja': 'Demo · Los pedidos y pagos no son reales',
    'demo.verDemo': 'Ver demo',

    'barra.horario': 'Abierto 24/7 · Envío a domicilio · Retiro en tienda',
    'barra.idioma': 'English',
    'tema.cambiar': 'Cambiar entre modo claro y oscuro',
    'tema.claro': 'Modo claro',
    'tema.oscuro': 'Modo oscuro',

    'marca.nombre': 'Pulpería El Tico',
    'marca.tipo': 'Mini súper y licorera',
    'marca.inicio': 'Ir al inicio',

    'nav.apps': 'Las 3 apps',
    'nav.pedido': 'Cómo funciona',
    'nav.secciones': 'La tienda',
    'nav.proyecto': 'El proyecto',

    'hero.etiqueta': 'Tienda en línea para comercios de barrio',
    'hero.titulo': 'Tu pulpería, abierta en línea',
    'hero.texto':
      'Catálogo, pedidos en tiempo real, entregas con las motos de la tienda y pagos por SINPE Móvil. Todo administrado por el dueño, sin depender de un programador.',
    'hero.codigo': 'Ver el código',

    'apps.titulo': 'Tres apps, un solo sistema',
    'apps.texto':
      'Probá cada una. Lo que hagás queda en tu propia burbuja: solo lo ves vos y se borra solo.',
    'apps.probar': 'Probar',
    'apps.cliente': 'Cliente',
    'apps.cliente.desc': 'Comprá como lo haría cualquier vecino.',
    'apps.cliente.1': 'Catálogo por secciones y búsqueda',
    'apps.cliente.2': 'Ubicación exacta en el mapa',
    'apps.cliente.3': 'Pago por SINPE (simulado), datáfono o en tienda',
    'apps.admin': 'Administración',
    'apps.admin.desc': 'Manejá la tienda desde el panel.',
    'apps.admin.1': 'Pedidos en tiempo real con aviso sonoro',
    'apps.admin.2': 'Productos, secciones, banners y promociones',
    'apps.admin.3': 'Temas de temporada en claro y oscuro',
    'apps.repartidor': 'Repartidor',
    'apps.repartidor.desc': 'Entregá los pedidos desde la moto.',
    'apps.repartidor.1': 'Entregas asignadas con la ubicación exacta',
    'apps.repartidor.2': 'Abrí la ruta en Waze o Google Maps',
    'apps.repartidor.3': 'Marcá "en camino" y "entregado"',

    'pedido.titulo': 'Un pedido, de punta a punta',
    'pedido.1': 'El cliente pide',
    'pedido.1.desc': 'Elige productos, marca su ubicación y paga',
    'pedido.2': 'La tienda confirma',
    'pedido.2.desc': 'Revisa el SINPE y asigna una moto',
    'pedido.3': 'La moto entrega',
    'pedido.3.desc': 'Ruta exacta y verificación de cédula',

    'secciones.titulo': 'Lo que hay en la pulpería',
    'secciones.texto':
      'Unos 100 productos de ejemplo, con marcas inventadas, en secciones que el dueño crea y ordena desde el panel.',
    'secciones.licores': 'Licores',
    'secciones.cervezas': 'Cervezas',
    'secciones.vinos': 'Vinos',
    'secciones.snacks': 'Snacks',
    'secciones.refrescos': 'Refrescos',
    'secciones.panaderia': 'Panadería',
    'secciones.abarrotes': 'Abarrotes',

    'proyecto.titulo': 'El proyecto',
    'proyecto.texto':
      'Construido como producto reutilizable: cada comercio tiene su propia instalación, con su marca y sus datos.',
    'proyecto.autor': 'Diseño y desarrollo: Leo Barrantes',

    'modal.titulo': '¿Qué app querés probar?',
    'modal.texto': 'Podés cambiar de app cuando querás desde la franja de arriba.',
    'modal.cerrar': 'Cerrar',

    'construccion.titulo': 'En construcción',
    'construccion.texto': 'Esta app todavía se está construyendo. Volvé pronto.',
    'construccion.volver': 'Volver a la portada',

    'pie.tienda': 'Pulpería El Tico',
    'pie.tienda.1': 'Mini súper y licorera (ficticio)',
    'pie.tienda.2': 'Abierto 24 horas, todos los días',
    'pie.demo': 'Sobre la demo',
    'pie.demo.1': 'Los pedidos y pagos no son reales',
    'pie.demo.2': 'Los datos se reinician solos',
    'pie.proyecto': 'Proyecto',
    'pie.proyecto.1': 'Código en GitHub',
    'pie.proyecto.2': 'Portafolio de Leo Barrantes',
    'pie.aviso': 'Aviso',
    'pie.aviso.1':
      'Venta de alcohol solo a mayores de 18. En la versión real se verifica la cédula al entregar.',
    'pie.subir': 'Volver arriba',
  },
  en: {
    'meta.titulo': 'Pulpería El Tico · Online store demo',
    'meta.descripcion':
      'Demo of an online store for neighborhood shops in Costa Rica: catalog, delivery with the shop’s own motorbikes and SINPE Móvil payments.',

    'demo.franja': 'Demo · Orders and payments are not real',
    'demo.verDemo': 'Try the demo',

    'barra.horario': 'Open 24/7 · Home delivery · In-store pickup',
    'barra.idioma': 'Español',
    'tema.cambiar': 'Switch between light and dark mode',
    'tema.claro': 'Light mode',
    'tema.oscuro': 'Dark mode',

    'marca.nombre': 'Pulpería El Tico',
    'marca.tipo': 'Convenience store and liquor shop',
    'marca.inicio': 'Go to home page',

    'nav.apps': 'The 3 apps',
    'nav.pedido': 'How it works',
    'nav.secciones': 'The store',
    'nav.proyecto': 'The project',

    'hero.etiqueta': 'Online store for neighborhood shops',
    'hero.titulo': 'Your corner store, open online',
    'hero.texto':
      'Catalog, real-time orders, delivery with the shop’s own motorbikes and SINPE Móvil payments. All managed by the owner, without relying on a developer.',
    'hero.codigo': 'View the code',

    'apps.titulo': 'Three apps, one system',
    'apps.texto':
      'Try each one. Everything you do stays in your own bubble: only you see it, and it clears itself.',
    'apps.probar': 'Try it',
    'apps.cliente': 'Customer',
    'apps.cliente.desc': 'Shop like any neighbor would.',
    'apps.cliente.1': 'Catalog by section and search',
    'apps.cliente.2': 'Exact location on the map',
    'apps.cliente.3': 'Pay with SINPE (simulated), card on delivery or in store',
    'apps.admin': 'Admin',
    'apps.admin.desc': 'Run the store from the dashboard.',
    'apps.admin.1': 'Real-time orders with sound alerts',
    'apps.admin.2': 'Products, sections, banners and promotions',
    'apps.admin.3': 'Seasonal themes in light and dark',
    'apps.repartidor': 'Rider',
    'apps.repartidor.desc': 'Deliver orders from the motorbike.',
    'apps.repartidor.1': 'Assigned deliveries with the exact location',
    'apps.repartidor.2': 'Open the route in Waze or Google Maps',
    'apps.repartidor.3': 'Mark "on the way" and "delivered"',

    'pedido.titulo': 'One order, end to end',
    'pedido.1': 'The customer orders',
    'pedido.1.desc': 'Picks products, pins the location and pays',
    'pedido.2': 'The store confirms',
    'pedido.2.desc': 'Checks the SINPE payment and assigns a motorbike',
    'pedido.3': 'The rider delivers',
    'pedido.3.desc': 'Exact route and ID check',

    'secciones.titulo': 'What’s in the store',
    'secciones.texto':
      'About 100 sample products with made-up brands, in sections the owner creates and orders from the dashboard.',
    'secciones.licores': 'Spirits',
    'secciones.cervezas': 'Beer',
    'secciones.vinos': 'Wine',
    'secciones.snacks': 'Snacks',
    'secciones.refrescos': 'Soft drinks',
    'secciones.panaderia': 'Bakery',
    'secciones.abarrotes': 'Groceries',

    'proyecto.titulo': 'The project',
    'proyecto.texto':
      'Built as a reusable product: each shop gets its own installation, with its own brand and data.',
    'proyecto.autor': 'Design and development: Leo Barrantes',

    'modal.titulo': 'Which app do you want to try?',
    'modal.texto': 'You can switch apps anytime from the banner at the top.',
    'modal.cerrar': 'Close',

    'construccion.titulo': 'Under construction',
    'construccion.texto': 'This app is still being built. Come back soon.',
    'construccion.volver': 'Back to the home page',

    'pie.tienda': 'Pulpería El Tico',
    'pie.tienda.1': 'Convenience store and liquor shop (fictional)',
    'pie.tienda.2': 'Open 24 hours, every day',
    'pie.demo': 'About the demo',
    'pie.demo.1': 'Orders and payments are not real',
    'pie.demo.2': 'Data resets automatically',
    'pie.proyecto': 'Project',
    'pie.proyecto.1': 'Code on GitHub',
    'pie.proyecto.2': 'Leo Barrantes’ portfolio',
    'pie.aviso': 'Notice',
    'pie.aviso.1':
      'Alcohol sold to adults 18+ only. In the real version, ID is checked on delivery.',
    'pie.subir': 'Back to top',
  },
} as const;

export type ClaveUI = keyof (typeof ui)[typeof idiomaPorDefecto];
