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
    'demo.franja': 'Demo · Los pedidos y pagos no son reales',
    'demo.verDemo': 'Ver demo',
    'portada.titulo': 'Pulpería El Tico',
    'portada.subtitulo':
      'Una tienda en línea completa para comercios de barrio: catálogo, entregas en moto propia y pagos por SINPE Móvil.',
    'portada.apps.cliente': 'Cliente',
    'portada.apps.cliente.desc': 'Comprá, marcá tu ubicación y pagá con SINPE (simulado).',
    'portada.apps.admin': 'Administración',
    'portada.apps.admin.desc': 'Confirmá pagos, asigná motos y editá la tienda.',
    'portada.apps.repartidor': 'Repartidor',
    'portada.apps.repartidor.desc': 'Mirá tus entregas, abrí la ruta y marcá "entregado".',
    'portada.pronto': 'En construcción',
    'pie.hechoPor': 'Proyecto de Leo Barrantes',
    'idioma.cambiar': 'English',
  },
  en: {
    'demo.franja': 'Demo · Orders and payments are not real',
    'demo.verDemo': 'Try the demo',
    'portada.titulo': 'Pulpería El Tico',
    'portada.subtitulo':
      'A complete online store for neighborhood shops: catalog, delivery with the shop’s own motorbikes, and SINPE Móvil payments.',
    'portada.apps.cliente': 'Customer',
    'portada.apps.cliente.desc':
      'Shop, pin your location on the map and pay with SINPE (simulated).',
    'portada.apps.admin': 'Admin',
    'portada.apps.admin.desc': 'Confirm payments, assign motorbikes and edit the store.',
    'portada.apps.repartidor': 'Rider',
    'portada.apps.repartidor.desc':
      'See your deliveries, open the route and mark them "delivered".',
    'portada.pronto': 'Under construction',
    'pie.hechoPor': 'A project by Leo Barrantes',
    'idioma.cambiar': 'Español',
  },
} as const;

export type ClaveUI = keyof (typeof ui)[typeof idiomaPorDefecto];
