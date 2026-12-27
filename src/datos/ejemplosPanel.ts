/**
 * Ejemplos para las pantallas del panel que todavía no tienen datos
 * reales (promociones y anuncios). Todo es ficticio.
 */
import type { TextoBilingue } from '@/i18n/utils';

export interface PromoEjemplo {
  nombre: TextoBilingue;
  detalle: TextoBilingue;
  etiqueta: string;
}

export const promosEjemplo: PromoEjemplo[] = [
  {
    nombre: { es: 'Cervezas -20 %', en: 'Beer 20% off' },
    detalle: { es: 'Viernes y sábado', en: 'Friday and Saturday' },
    etiqueta: '%',
  },
  {
    nombre: { es: '2x1 en Hielo Glaciar', en: 'Glaciar Ice 2-for-1' },
    detalle: { es: 'Hasta el domingo', en: 'Until Sunday' },
    etiqueta: '2X1',
  },
  {
    nombre: { es: 'Envío gratis', en: 'Free delivery' },
    detalle: { es: 'Compras desde ₡25 000', en: 'Orders from ₡25,000' },
    etiqueta: 'ENVÍO',
  },
];

export type EstadoAnuncio = 'publicado' | 'programado' | 'oculto' | 'borrador';
export type FormatoAnuncio = 'corto' | 'emergente' | 'externo' | 'horizontal';

export interface AnuncioEjemplo {
  titulo: TextoBilingue;
  formato: FormatoAnuncio;
  detalle: string;
  estado: EstadoAnuncio;
  vistas?: number;
}

export const anunciosEjemplo: AnuncioEjemplo[] = [
  {
    titulo: { es: 'Kit de fiesta', en: 'Party kit' },
    formato: 'corto',
    detalle: '9:16 · 0:30',
    estado: 'publicado',
    vistas: 1240,
  },
  {
    titulo: { es: 'Llegó el Ron Tucán Coco', en: 'Tucán Coconut Rum is here' },
    formato: 'corto',
    detalle: '9:16 · 0:15',
    estado: 'publicado',
    vistas: 860,
  },
  {
    titulo: { es: 'Especial Navidad', en: 'Christmas special' },
    formato: 'corto',
    detalle: '9:16 · 0:20',
    estado: 'programado',
  },
  {
    titulo: { es: 'Promo fin de semana', en: 'Weekend promo' },
    formato: 'emergente',
    detalle: 'Emergente',
    estado: 'publicado',
  },
  {
    titulo: { es: 'Cóctel de la semana', en: 'Cocktail of the week' },
    formato: 'externo',
    detalle: 'TikTok',
    estado: 'publicado',
  },
  {
    titulo: { es: 'Recorrido por la tienda', en: 'Store tour' },
    formato: 'horizontal',
    detalle: '16:9 · 0:45',
    estado: 'oculto',
  },
];
