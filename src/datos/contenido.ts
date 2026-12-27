/**
 * Contenido del inicio de la tienda (wireframe AdminContenido): las
 * diapositivas del banner y el orden de los bloques. Es contenido del
 * comercio, por eso va como { es, en } y no en las traducciones.
 *
 * PENDIENTE: editarlo desde el panel. Como las páginas se generan al
 * publicar, guardar el contenido tendrá que disparar una publicación.
 */
import type { TextoBilingue } from '@/i18n/utils';

export interface Diapositiva {
  id: string;
  etiqueta: TextoBilingue;
  titulo: TextoBilingue;
  subtitulo: TextoBilingue;
  boton: TextoBilingue;
  /** Ancla o ruta dentro de la tienda, sin el idioma: '#destacados', 'seccion/licores/'. */
  enlace: string;
  activa: boolean;
}

export type IdBloque = 'banner' | 'secciones' | 'destacados' | 'ofertas' | 'pasos' | 'ultimos';

export interface Bloque {
  id: IdBloque;
  visible: boolean;
}

export const diapositivas: Diapositiva[] = [
  {
    id: 'principal',
    etiqueta: { es: 'Abierto 24/7', en: 'Open 24/7' },
    titulo: { es: 'De día, de noche, siempre contigo', en: 'Day or night, always here for you' },
    subtitulo: {
      es: 'Licores, cervezas, snacks y lo que te haga falta. Pedí desde el celular y te lo llevamos.',
      en: 'Spirits, beer, snacks and whatever you need. Order from your phone and we bring it to you.',
    },
    boton: { es: 'Ver productos', en: 'Shop now' },
    enlace: '#destacados',
    activa: true,
  },
  {
    id: 'ofertas',
    etiqueta: { es: 'Ofertas', en: 'Deals' },
    titulo: { es: 'Ofertas de la semana', en: 'Deals of the week' },
    subtitulo: {
      es: 'Precios especiales en rones, cervezas y snacks para el fin de semana.',
      en: 'Special prices on rum, beer and snacks for the weekend.',
    },
    boton: { es: 'Ver ofertas', en: 'See deals' },
    enlace: '#ofertas',
    activa: true,
  },
  {
    id: 'retiro',
    etiqueta: { es: 'Sin costo', en: 'Free' },
    titulo: { es: 'Retirá en la tienda', en: 'Pick up in store' },
    subtitulo: {
      es: 'Pedí en línea y pasá por tu pedido cuando querás: te avisamos cuando esté listo.',
      en: 'Order online and pick it up whenever you want: we let you know when it is ready.',
    },
    boton: { es: 'Cómo funcionan las entregas', en: 'How delivery works' },
    enlace: 'entregas/',
    activa: true,
  },
];

export const bloques: Bloque[] = [
  { id: 'banner', visible: true },
  { id: 'secciones', visible: true },
  { id: 'destacados', visible: true },
  { id: 'ofertas', visible: true },
  { id: 'pasos', visible: true },
  { id: 'ultimos', visible: true },
];
