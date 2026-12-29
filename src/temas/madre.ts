import type { DefinicionTema } from './tipos';

/** En Costa Rica el Día de la Madre es el 15 de agosto. */
export const madre = {
  id: 'madre',
  prioridad: 20,
  calendario: { tipo: 'fijo', desde: [8, 1], hasta: [8, 15] },
  paleta: {
    claro: {
      fondo: '#fff3f8',
      superficie: '#fffdfe',
      acento: '#a13567',
      sobreAcento: '#ffffff',
      texto: '#381c2c',
      secundario: '#705463',
      borde: '#efdbe4',
      promo: '#a13567',
      sobrePromo: '#ffffff',
      acento2: '#467748',
      cielo1: '#ffe3f3',
      cielo2: '#f6efff',
      brillo: '#f2a3c1',
    },
    oscuro: {
      fondo: '#170912',
      superficie: '#2b1423',
      acento: '#f2a3c1',
      sobreAcento: '#220e1c',
      texto: '#faf0f4',
      secundario: '#d4b3c4',
      borde: '#4a2d3f',
      promo: '#f2a3c1',
      sobrePromo: '#220e1c',
      acento2: '#81b482',
      cielo1: '#3f142f',
      cielo2: '#1a1029',
      brillo: '#ffc2da',
    },
  },
  letra: { familia: "'Cormorant Garamond', serif", peso: 700, escala: 1.12 },
  forma: { radio: 18, boton: 999 },
  ambiente: {
    cuelga: 'margarita',
    vuela: 'mariposa',
    movimiento: 'cruza',
    asoma: 'taza',
    salta: 'petalo',
    brota: 'tulipan',
  },
  icono:
    '<circle cx="12" cy="9" r="2.2"/><path d="M12 6.800c-1-3 2.5-4.5 3-1.5 3-.8 4 3 1.2 3.7 2 2.3-1.2 4.6-2.9 2.3-.8 2.9-4.6 2.4-3.7-.6-3 .5-4-3.2-1-3.900M12 13v8M12 18c2-2.5 4-2.5 5.5-2.5-.5 2-2.5 3.5-5.5 3.5"/>',
  contenido: {
    barra: {
      es: 'Día de la Madre · Regalos listos con envío 24/7',
      en: 'Mother’s Day · Ready-made gifts delivered 24/7',
    },
    etiqueta: { es: 'Día de la Madre', en: 'Mother’s Day' },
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
    coleccion: [
      'espumante-burbuja-moscato',
      'crema-cafe-montana',
      'queque-seco-horno',
      'cafe-montana-molido',
      'chocolate-cacao-tico-oscuro',
      'vino-garza-blanca-rosado',
      'cangrejos-horno',
      'galletas-avena-horno',
      'vino-garza-blanca-blanco',
      'pan-dulce-horno',
    ],
  },
} as const satisfies DefinicionTema;
