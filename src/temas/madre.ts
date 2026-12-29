import type { DefinicionTema } from './tipos';

/** En Costa Rica el Día de la Madre es el 15 de agosto. */
export const madre = {
  id: 'madre',
  prioridad: 20,
  calendario: { tipo: 'fijo', desde: [8, 1], hasta: [8, 15] },
  paleta: {
    claro: {
      fondo: '#faf5f7',
      superficie: '#fffdfe',
      acento: '#a13567',
      sobreAcento: '#ffffff',
      texto: '#2f2229',
      secundario: '#665960',
      borde: '#e8dee2',
      promo: '#a13567',
      sobrePromo: '#ffffff',
      acento2: '#467748',
      cielo1: '#f5ebef',
      cielo2: '#f4f2f9',
      brillo: '#f2a3c1',
    },
    oscuro: {
      fondo: '#130c11',
      superficie: '#251820',
      acento: '#f2a3c1',
      sobreAcento: '#220e1c',
      texto: '#f7f2f4',
      secundario: '#cab8c1',
      borde: '#42323c',
      promo: '#f2a3c1',
      sobrePromo: '#220e1c',
      acento2: '#81b482',
      cielo1: '#32202a',
      cielo2: '#181320',
      brillo: '#ffc2da',
    },
  },
  letra: { familia: "'Cormorant Garamond', serif", peso: 700, escala: 1.12 },
  forma: { radio: 18, boton: 999 },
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
