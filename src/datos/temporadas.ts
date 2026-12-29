/**
 * Contenido de cada tema de temporada (wireframes Tema*, TemaNavidadMovil
 * e InicioHalloween): la barra de promos, el banner y la sección especial
 * del inicio. Es contenido del comercio, por eso va como { es, en }.
 *
 * Cada tarjeta de la sección especial apunta a un producto real del
 * catálogo: el precio que se ve es el de ese producto, no uno inventado.
 *
 * PENDIENTE: editarlo desde Panel → Temas. Los servicios extra de los
 * wireframes (envolver para regalo, tarjeta escrita a mano) no existen
 * todavía; cuando el comercio los defina se agregan aquí y en el checkout.
 */
import type { TextoBilingue } from '@/i18n/utils';
import type { Tema } from '@/lib/temas';

export type Temporada = Exclude<Tema, 'clasico'>;

export interface TarjetaEspecial {
  nombre: TextoBilingue;
  detalle: TextoBilingue;
  /** Id del producto en el catálogo; si falta, la tarjeta no lleva precio. */
  producto?: string;
  /** Texto corto encima del nombre (Día del Padre, Fiestas patrias). */
  etiqueta?: TextoBilingue;
}

/** Lo que la administración puede cambiar de cada tema (Panel → Temas). */
export const CAMPOS_EDITABLES = ['barra', 'titulo', 'subtitulo', 'boton'] as const;
export type CampoEditable = (typeof CAMPOS_EDITABLES)[number];
export type TextosTemporada = Record<CampoEditable, { es: string; en: string }>;

/** Largo máximo de cada texto, para que el banner no se rompa. */
export const LARGO_MAXIMO: Record<CampoEditable, number> = {
  barra: 70,
  titulo: 40,
  subtitulo: 90,
  boton: 32,
};

export type ErrorTextos = Partial<Record<`${CampoEditable}.${'es' | 'en'}`, 'vacio' | 'largo'>>;

/** Revisa los textos editados: los dos idiomas llenos y sin pasarse de largo. */
export function validarTextosTemporada(t: TextosTemporada): ErrorTextos {
  const errores: ErrorTextos = {};
  for (const campo of CAMPOS_EDITABLES) {
    for (const idioma of ['es', 'en'] as const) {
      const valor = t[campo]?.[idioma]?.trim() ?? '';
      if (!valor) errores[`${campo}.${idioma}`] = 'vacio';
      else if (valor.length > LARGO_MAXIMO[campo]) errores[`${campo}.${idioma}`] = 'largo';
    }
  }
  return errores;
}

/** Los textos originales de un tema, listos para editar. */
export function textosDe(c: ContenidoTemporada): TextosTemporada {
  const par = (x: TextoBilingue) => ({ es: x.es, en: x.en ?? x.es });
  return {
    barra: par(c.barra),
    titulo: par(c.titulo),
    subtitulo: par(c.subtitulo),
    boton: par(c.boton),
  };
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
  /** Fecha de la cuenta regresiva (mes 1-12), si el tema lleva una. */
  cuenta?: { mes: number; dia: number; texto: TextoBilingue; conHoras?: boolean };
}

export const contenidoTemporadas: Record<Temporada, ContenidoTemporada> = {
  navidad: {
    barra: {
      es: 'NAVIDAD · Canastas y regalos con envío 24/7',
      en: 'CHRISTMAS · Gift baskets delivered 24/7',
    },
    etiqueta: { es: 'Tema Navidad', en: 'Christmas theme' },
    fechas: { es: '01 dic – 06 ene', en: 'Dec 01 – Jan 06' },
    titulo: { es: 'Brindá esta Navidad', en: 'Raise a glass this Christmas' },
    subtitulo: {
      es: 'Licores, vinos y todo para la cena, 24/7.',
      en: 'Spirits, wine and everything for dinner, 24/7.',
    },
    boton: { es: 'Ver regalos y canastas', en: 'See gifts and baskets' },
    enlace: 'seccion/vinos/',
    tituloOfertas: { es: 'Especiales navideños', en: 'Christmas specials' },
    cuenta: { mes: 12, dia: 25, texto: { es: 'días para Navidad', en: 'days until Christmas' } },
    especial: {
      titulo: { es: 'Canastas y regalos', en: 'Gift baskets' },
      tarjetas: [
        {
          nombre: { es: 'Para la cena', en: 'For dinner' },
          detalle: { es: 'Un tinto que combina con todo', en: 'A red that goes with everything' },
          producto: 'vino-cerro-alto-reserva',
        },
        {
          nombre: { es: 'Para brindar', en: 'For a toast' },
          detalle: { es: 'Espumante para la medianoche', en: 'Sparkling wine for midnight' },
          producto: 'espumante-burbuja',
        },
        {
          nombre: { es: 'Regalo premium', en: 'Premium gift' },
          detalle: { es: 'Whisky de 12 años', en: '12-year whisky' },
          producto: 'whisky-roble-negro',
        },
        {
          nombre: { es: 'Para la sobremesa', en: 'After dinner' },
          detalle: { es: 'Crema de café para el cafecito', en: 'Coffee cream for dessert' },
          producto: 'crema-cafe-montana',
        },
      ],
    },
  },
  halloween: {
    barra: {
      es: 'PROMO DE TEMPORADA · Todo para tu fiesta de Halloween',
      en: 'SEASONAL PROMO · Everything for your Halloween party',
    },
    etiqueta: { es: 'Tema Halloween', en: 'Halloween theme' },
    fechas: { es: '01 oct – 01 nov', en: 'Oct 01 – Nov 01' },
    titulo: { es: 'Noche de Halloween', en: 'Halloween night' },
    subtitulo: {
      es: 'Todo para tu fiesta: licores, snacks y hielo, 24/7.',
      en: 'Everything for your party: spirits, snacks and ice, 24/7.',
    },
    boton: { es: 'Ver kits de fiesta', en: 'See party kits' },
    enlace: 'seccion/licores/',
    tituloOfertas: { es: 'Promos de Halloween', en: 'Halloween deals' },
    cuenta: {
      mes: 10,
      dia: 31,
      conHoras: true,
      texto: { es: 'La noche de brujas empieza en', en: 'Halloween night starts in' },
    },
    especial: {
      titulo: { es: 'Kits de terror para tu fiesta', en: 'Spooky party kits' },
      tarjetas: [
        {
          nombre: { es: 'Kit Zombie', en: 'Zombie kit' },
          detalle: { es: 'Guaro para el grupo', en: 'Guaro for the crowd' },
          producto: 'guaro-machete',
        },
        {
          nombre: { es: 'Kit Vampiro', en: 'Vampire kit' },
          detalle: { es: 'Vino tinto, bien oscuro', en: 'Dark red wine' },
          producto: 'vino-garza-blanca-tinto',
        },
        {
          nombre: { es: 'Kit Bruja', en: 'Witch kit' },
          detalle: { es: 'Cócteles listos', en: 'Ready-made cocktails' },
          producto: 'cocktail-listo-mojito',
        },
        {
          nombre: { es: 'Kit Calabaza', en: 'Pumpkin kit' },
          detalle: { es: 'Bocas para compartir', en: 'Snacks to share' },
          producto: 'mezcla-botanas',
        },
      ],
    },
  },
  patrias: {
    barra: {
      es: '15 DE SETIEMBRE · Especiales patrios con envío 24/7',
      en: 'SEPTEMBER 15 · Independence Day specials, delivered 24/7',
    },
    etiqueta: { es: 'Tema Independencia', en: 'Independence theme' },
    fechas: { es: '01 – 15 set', en: 'Sep 01 – 15' },
    titulo: { es: 'Viva Costa Rica', en: 'Viva Costa Rica' },
    subtitulo: {
      es: 'Celebrá el 15 con lo más tico: guaro, cerveza y bocas.',
      en: 'Celebrate the 15th the Tico way: guaro, beer and snacks.',
    },
    boton: { es: 'Ver especiales patrios', en: 'See Independence specials' },
    enlace: 'seccion/licores/',
    tituloOfertas: { es: 'Especiales de Independencia', en: 'Independence specials' },
    especial: {
      titulo: { es: 'Lo más tico', en: 'The most Tico' },
      tarjetas: [
        {
          etiqueta: { es: 'Clásico', en: 'Classic' },
          nombre: { es: 'Guaro', en: 'Guaro' },
          detalle: { es: 'El de todas las fiestas', en: 'The party classic' },
          producto: 'guaro-machete',
        },
        {
          etiqueta: { es: 'Bien fría', en: 'Ice cold' },
          nombre: { es: 'Cerveza', en: 'Beer' },
          detalle: { es: 'Para el desfile', en: 'For the parade' },
          producto: 'cerveza-quetzal-lager',
        },
        {
          etiqueta: { es: 'Cafecito', en: 'Coffee time' },
          nombre: { es: 'Crema de café', en: 'Coffee cream' },
          detalle: { es: 'Con café de altura', en: 'With highland coffee' },
          producto: 'crema-cafe-montana',
        },
        {
          etiqueta: { es: 'Bocas', en: 'Snacks' },
          nombre: { es: 'Chicharrones', en: 'Pork rinds' },
          detalle: { es: 'Para acompañar', en: 'On the side' },
          producto: 'chicharrones-pizote',
        },
      ],
    },
  },
  amor: {
    barra: {
      es: '14 DE FEBRERO · Regalos para pareja y amigos, envío 24/7',
      en: 'FEBRUARY 14 · Gifts for your partner and friends, delivered 24/7',
    },
    etiqueta: { es: 'Tema Amor y Amistad', en: 'Valentine’s theme' },
    fechas: { es: '01 – 14 feb', en: 'Feb 01 – 14' },
    titulo: { es: 'Brindá con quien querés', en: 'Toast with the ones you love' },
    subtitulo: {
      es: 'Vinos, espumantes y chocolates para pareja o amigos.',
      en: 'Wine, sparkling and chocolate for partners or friends.',
    },
    boton: { es: 'Ver ideas para regalar', en: 'See gift ideas' },
    enlace: 'seccion/vinos/',
    tituloOfertas: { es: 'Especiales de Amor y Amistad', en: 'Valentine’s specials' },
    cuenta: {
      mes: 2,
      dia: 14,
      texto: { es: 'días para el 14 de febrero', en: 'days until February 14' },
    },
    especial: {
      titulo: { es: 'Amigo secreto por presupuesto', en: 'Secret friend by budget' },
      tarjetas: [
        {
          nombre: { es: 'Un detalle', en: 'A small treat' },
          detalle: { es: 'Chocolate', en: 'Chocolate' },
          producto: 'chocolate-cacao-tico',
        },
        {
          nombre: { es: 'Para compartir', en: 'To share' },
          detalle: { es: 'Vino rosado', en: 'Rosé wine' },
          producto: 'vino-garza-blanca-rosado',
        },
        {
          nombre: { es: 'Para brindar', en: 'For a toast' },
          detalle: { es: 'Espumante dulce', en: 'Sweet sparkling' },
          producto: 'espumante-burbuja-moscato',
        },
        {
          nombre: { es: 'Regalo premium', en: 'Premium gift' },
          detalle: { es: 'Whisky de 12 años', en: '12-year whisky' },
          producto: 'whisky-roble-negro',
        },
      ],
    },
  },
  madre: {
    barra: {
      es: 'DÍA DE LA MADRE · Regalos listos con envío 24/7',
      en: 'MOTHER’S DAY · Ready-made gifts delivered 24/7',
    },
    etiqueta: { es: 'Tema Día de la Madre', en: 'Mother’s Day theme' },
    fechas: { es: '01 – 15 ago', en: 'Aug 01 – 15' },
    titulo: { es: 'Para mamá, lo mejor', en: 'The best for mom' },
    subtitulo: {
      es: 'Vinos, cremas, chocolates y detalles para su día.',
      en: 'Wine, cream liqueurs, chocolate and treats for her day.',
    },
    boton: { es: 'Ver regalos para mamá', en: 'See gifts for mom' },
    enlace: 'seccion/vinos/',
    tituloOfertas: { es: 'Regalos del Día de la Madre', en: 'Mother’s Day gifts' },
    cuenta: {
      mes: 8,
      dia: 15,
      texto: { es: 'días para el Día de la Madre', en: 'days until Mother’s Day' },
    },
    especial: {
      titulo: { es: 'Armá su regalo en 3 pasos', en: 'Build her gift in 3 steps' },
      tarjetas: [
        {
          nombre: { es: 'Elegí la base', en: 'Pick the base' },
          detalle: {
            es: 'Vino, espumante o crema de licor',
            en: 'Wine, sparkling or cream liqueur',
          },
          producto: 'vino-garza-blanca-rosado',
        },
        {
          nombre: { es: 'Sumale un detalle', en: 'Add a treat' },
          detalle: { es: 'Chocolates o galletas', en: 'Chocolate or cookies' },
          producto: 'chocolate-cacao-tico-oscuro',
        },
        {
          nombre: { es: 'Pedí y te lo llevamos', en: 'Order and we deliver' },
          detalle: { es: 'A cualquier hora, en moto', en: 'Any time, by motorbike' },
        },
      ],
    },
  },
  padre: {
    barra: {
      es: 'DÍA DEL PADRE · Regalos listos con envío 24/7',
      en: 'FATHER’S DAY · Ready-made gifts delivered 24/7',
    },
    etiqueta: { es: 'Tema Día del Padre', en: 'Father’s Day theme' },
    fechas: { es: 'junio · 3.er domingo', en: 'June · 3rd Sunday' },
    titulo: { es: 'Para papá, un buen trago', en: 'A good drink for dad' },
    subtitulo: {
      es: 'Whisky, cervezas y todo para la parrilla.',
      en: 'Whisky, beer and everything for the grill.',
    },
    boton: { es: 'Ver regalos para papá', en: 'See gifts for dad' },
    enlace: 'seccion/licores/',
    tituloOfertas: { es: 'Regalos del Día del Padre', en: 'Father’s Day gifts' },
    especial: {
      titulo: { es: 'Elegí el regalo de papá', en: 'Choose dad’s gift' },
      tarjetas: [
        {
          etiqueta: { es: 'El clásico', en: 'The classic' },
          nombre: { es: 'Whisky', en: 'Whisky' },
          detalle: { es: 'Suave y versátil', en: 'Smooth and versatile' },
          producto: 'whisky-roble-negro-joven',
        },
        {
          etiqueta: { es: 'El parrillero', en: 'The griller' },
          nombre: { es: 'Cerveza artesanal', en: 'Craft beer' },
          detalle: { es: 'IPA para la parrilla', en: 'An IPA for the grill' },
          producto: 'cerveza-colibri-ipa',
        },
        {
          etiqueta: { es: 'El premium', en: 'The premium' },
          nombre: { es: 'Reserva especial', en: 'Special reserve' },
          detalle: { es: 'Whisky de 12 años', en: '12-year whisky' },
          producto: 'whisky-roble-negro',
        },
      ],
    },
  },
};
