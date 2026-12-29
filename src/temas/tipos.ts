/** Todo lo que define un tema. Un archivo por tema en esta carpeta. */
import type { TextoBilingue } from '@/i18n/utils';

/**
 * Colores de un tema en un modo, diseñados en OKLCH (docs/guias/paletas.md).
 * tests/temas.test.ts revisa que todo texto pase el contraste WCAG AA.
 */
export interface Paleta {
  /** Fondo de la página */
  fondo: string;
  /** Tarjetas, banner y encabezado */
  superficie: string;
  /** Botones principales */
  acento: string;
  /** Texto sobre el acento */
  sobreAcento: string;
  texto: string;
  secundario: string;
  borde: string;
  /** Barra de promos e insignias */
  promo: string;
  sobrePromo: string;
  /** Segundo color del tema, para detalles */
  acento2: string;
  /** Degradado del ambiente: de cielo1 (arriba) a cielo2 */
  cielo1: string;
  cielo2: string;
  /** Luz para resplandores y sombras de color */
  brillo: string;
}

/** Cuándo se activa un tema solo. Las fechas van por el calendario de Costa Rica. */
export type Calendario =
  | { tipo: 'fijo'; desde: [mes: number, dia: number]; hasta: [mes: number, dia: number] }
  /** Fechas que cambian cada año: días antes y después de un evento. */
  | { tipo: 'movil'; evento: EventoMovil; antes: number; despues: number }
  /** Días de partido (src/datos/partidos.ts), desde unos días antes. */
  | { tipo: 'partidos'; antes: number };

export type EventoMovil = 'pascua' | 'dia-del-padre' | 'black-friday';

export interface TarjetaEspecial {
  nombre: TextoBilingue;
  detalle: TextoBilingue;
  /** Id del producto en el catálogo; si falta, la tarjeta no lleva precio. */
  producto?: string;
  /** Texto corto encima del nombre. */
  etiqueta?: TextoBilingue;
}

export interface ContenidoTemporada {
  barra: TextoBilingue;
  etiqueta: TextoBilingue;
  fechas: TextoBilingue;
  titulo: TextoBilingue;
  subtitulo: TextoBilingue;
  boton: TextoBilingue;
  /** Ruta dentro de la tienda, sin el idioma. */
  enlace: string;
  /** Título de la fila de ofertas mientras el tema está activo. */
  tituloOfertas: TextoBilingue;
  especial: { titulo: TextoBilingue; nota?: TextoBilingue; tarjetas: TarjetaEspecial[] };
  /** Productos del catálogo que se destacan en el inicio durante el tema. */
  coleccion: string[];
  /** Fecha de la cuenta regresiva (mes 1-12), si el tema lleva una. */
  cuenta?: { mes: number; dia: number; texto: TextoBilingue; conHoras?: boolean };
}

/** Lo que flota despacio por toda la tienda (src/lib/ambiente.ts). */
export interface Ambiente {
  forma: 'copo' | 'hoja' | 'papelillo' | 'corazon' | 'petalo' | 'brasa' | 'burbuja' | 'destello';
  /** Sube en vez de caer (burbujas, brasas, corazones). */
  sube?: boolean;
  colores: readonly string[];
}

export interface DefinicionTema {
  id: string;
  /** Si dos temas coinciden en una fecha, gana el de mayor prioridad. */
  prioridad: number;
  /** null: no se activa solo, únicamente a mano. */
  calendario: Calendario | null;
  paleta: { claro: Paleta; oscuro: Paleta };
  /** Letra de los títulos del tema. */
  letra: {
    familia: string;
    peso: number;
    escala?: number;
    mayusculas?: boolean;
    espaciado?: string;
  };
  /** Carácter de las formas: esquinas (px) y botones. */
  forma: { radio: number; boton: number };
  /** Qué parte del alto del video se ve cuando el banner lo recorta (0% arriba, 100% abajo). */
  encuadre?: string;
  ambiente: Ambiente;
  /** Trazos del ícono, sobre una grilla de 24. */
  icono: string;
  contenido: ContenidoTemporada;
}
