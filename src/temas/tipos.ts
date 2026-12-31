/** Todo lo que define un tema. Un archivo por tema en esta carpeta. */
import type { Forma } from '@/lib/ambiente/formas';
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
  cuenta?: {
    mes: number;
    dia: number;
    texto: TextoBilingue;
    conHoras?: boolean;
    /** Lo que dice al llegar a cero y los dos días siguientes. {anio} es el año que empieza. */
    llegada?: TextoBilingue;
  };
}

/**
 * El fondo de "Elegidos para la temporada": public/escenarios/<id>.webp, de
 * scripts/escenarios. Siempre es una escena de noche, como el banner.
 */
export interface Escenario {
  /** Degradado del cielo, de arriba hacia abajo. */
  cielo: [string, ...string[]];
}

/** Cómo cruza la página lo que vuela. */
export type Movimiento = 'cae' | 'sube' | 'cruza' | 'rebota';

/**
 * El elenco del tema: un personaje distinto para cada parte de la tienda.
 * Los dibujos están en src/lib/ambiente/formas.ts y ningún tema repite los
 * de otro (lo revisa tests/temas.test.ts).
 */
export interface Ambiente {
  /** Guirnalda sobre "Comprá por sección". */
  cuelga: Forma;
  /** Vuela entre los productos, sobre la calle del pie y en las demás páginas. */
  vuela: Forma;
  movimiento: Movimiento;
  /** Se asoma por detrás de los productos destacados. */
  asoma: Forma;
  /** Salta desde las orillas de la franja de ofertas. */
  salta: Forma;
  /** Brota alrededor de "Recién agregados". */
  brota: Forma;
  /** Lo que pasa en el cielo del escenario y del mapa. */
  cielo?: 'fuegos';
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
  escenario?: Escenario;
  /** El mapa del pie va siempre de noche, también en modo claro. */
  mapaDeNoche?: boolean;
  /** Trazos del ícono, sobre una grilla de 24. */
  icono: string;
  contenido: ContenidoTemporada;
}
