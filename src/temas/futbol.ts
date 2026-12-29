import type { DefinicionTema } from './tipos';

/** Se activa solo los días de partido: la lista está en src/datos/partidos.ts. */
export const futbol = {
  id: 'futbol',
  prioridad: 35,
  calendario: { tipo: 'partidos', antes: 1 },
  paleta: {
    claro: {
      fondo: '#f3f9f1',
      superficie: '#fdfefd',
      acento: '#0f6428',
      sobreAcento: '#ffffff',
      texto: '#112719',
      secundario: '#496050',
      borde: '#d8e4d5',
      promo: '#0d4a22',
      sobrePromo: '#ffffff',
      acento2: '#2a75ba',
      cielo1: '#ddf8d7',
      cielo2: '#eff8ed',
      brillo: '#72d699',
    },
    oscuro: {
      fondo: '#031108',
      superficie: '#072212',
      acento: '#78d86e',
      sobreAcento: '#081307',
      texto: '#edf6f0',
      secundario: '#adc5b4',
      borde: '#213e2c',
      promo: '#195c2e',
      sobrePromo: '#ffffff',
      acento2: '#e8cd62',
      cielo1: '#003015',
      cielo2: '#001908',
      brillo: '#92d98a',
    },
  },
  letra: {
    familia: 'var(--fuente-titulos)',
    peso: 700,
    escala: 1.12,
    espaciado: '0',
  },
  forma: { radio: 8, boton: 6 },
  encuadre: '40%', // la bola sube: se deja aire arriba
  ambiente: { forma: 'papelillo', colores: ['#35b04a', '#ffffff', '#f2c230'] },
  icono:
    '<circle cx="12" cy="12" r="9"/><path d="m12 8 3.8 2.8-1.5 4.400H9.700l-1.5-4.400zM12 3v5M20.5 9.5l-4.7 1.300M17.5 19l-3.2-3.800M6.5 19l3.2-3.800M3.5 9.5l4.7 1.3"/>',
  contenido: {
    barra: {
      es: 'Día de partido · Bocas y bebidas antes del pitazo',
      en: 'Match day · Snacks and drinks before kick-off',
    },
    etiqueta: { es: 'Fútbol', en: 'Football' },
    fechas: { es: 'Días de partido', en: 'Match days' },
    titulo: { es: 'El partido se ve en casa', en: 'Watch the match at home' },
    subtitulo: {
      es: 'Cervezas, snacks y hielo antes de que empiece el partido.',
      en: 'Beer, snacks and ice before the match starts.',
    },
    boton: { es: 'Armar la mejenga', en: 'Get match-ready' },
    enlace: 'seccion/snacks/',
    tituloOfertas: { es: 'Ofertas de partido', en: 'Match-day deals' },
    especial: {
      titulo: { es: 'Alineación titular', en: 'Starting lineup' },
      tarjetas: [
        {
          etiqueta: { es: 'Capitana', en: 'Captain' },
          nombre: { es: 'Cerveza lager', en: 'Lager' },
          detalle: { es: 'Six pack bien frío', en: 'Ice-cold six pack' },
          producto: 'cerveza-quetzal-lager',
        },
        {
          etiqueta: { es: 'Delantero', en: 'Striker' },
          nombre: { es: 'Nachos con queso', en: 'Cheese nachos' },
          detalle: { es: 'Para compartir', en: 'To share' },
          producto: 'nachos-zapote',
        },
        {
          etiqueta: { es: 'Medio campo', en: 'Midfield' },
          nombre: { es: 'Chicharrones', en: 'Pork rinds' },
          detalle: { es: 'Con chile y limón', en: 'With chili and lime' },
          producto: 'chicharrones-pizote',
        },
        {
          etiqueta: { es: 'Arquero', en: 'Keeper' },
          nombre: { es: 'Cola 2.5 L', en: '2.5 L cola' },
          detalle: { es: 'Alcanza para todos', en: 'Enough for everyone' },
          producto: 'cola-chispa',
        },
      ],
    },
    coleccion: [
      'cerveza-quetzal-lager',
      'cerveza-trueno-pilsen',
      'nachos-zapote',
      'chicharrones-pizote',
      'papas-yiguirro-limon',
      'cola-chispa',
      'mani-japones-cosecha',
      'hielo-glaciar',
      'tortillitas-zapote-picantes',
      'cerveza-trueno-sin-alcohol',
    ],
  },
} as const satisfies DefinicionTema;
