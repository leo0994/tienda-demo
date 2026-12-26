import type { NombreIcono } from '@/components/ui/Icono.astro';

/**
 * Las 3 apps de la demo (ADR-0004). La ruta es la misma en los dos
 * idiomas; los textos salen de src/i18n/ui.ts con la clave `apps.<id>`.
 */
export const apps = [
  { id: 'cliente', ruta: 'tienda', icono: 'carrito' },
  { id: 'admin', ruta: 'admin', icono: 'panel' },
  { id: 'repartidor', ruta: 'repartidor', icono: 'moto' },
] as const satisfies readonly { id: string; ruta: string; icono: NombreIcono }[];

export type App = (typeof apps)[number];

export const repositorio = 'https://github.com/leo0994/tienda-demo';
export const portafolio = 'https://leo0994.github.io/Portafolio/';

/** Qué se está viendo: la portada del producto o una de las 3 apps. */
export type AppDemo = 'portada' | App['id'];
