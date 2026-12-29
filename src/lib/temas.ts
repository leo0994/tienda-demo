/**
 * Temas de temporada. Cambian fondos, botones e ilustraciones; el color
 * de marca (logo, nombre, línea del encabezado, precios) queda fijo.
 * Las paletas salen de los wireframes (Tema*Claro / Tema*Oscuro) y se
 * convierten en CSS con cssTemporadas(); las ilustraciones y animaciones
 * viven en src/components/temporada/ y src/styles/temas.css.
 *
 * PENDIENTE: que el admin elija las fechas de cada tema desde el panel.
 */
export const temas = [
  'clasico',
  'navidad',
  'halloween',
  'patrias',
  'amor',
  'madre',
  'padre',
] as const;
export type Tema = (typeof temas)[number];

/** Fechas de cada tema: [mes, día] de inicio y fin, inclusive (mes 1-12). */
export const rangos: {
  tema: Exclude<Tema, 'clasico'>;
  desde: [number, number];
  hasta: [number, number];
}[] = [
  { tema: 'navidad', desde: [12, 1], hasta: [1, 6] },
  { tema: 'halloween', desde: [10, 1], hasta: [11, 1] },
  { tema: 'patrias', desde: [9, 1], hasta: [9, 15] },
  { tema: 'amor', desde: [2, 1], hasta: [2, 14] },
  // Día de la Madre en Costa Rica: 15 de agosto
  { tema: 'madre', desde: [8, 1], hasta: [8, 15] },
  // PENDIENTE: el Día del Padre es el tercer domingo de junio; por ahora,
  // un rango fijo que siempre lo incluye.
  { tema: 'padre', desde: [6, 10], hasta: [6, 21] },
];

/** El tema que corresponde a una fecha. Un rango puede cruzar el año (dic → ene). */
export function temaPorFecha(fecha: Date, lista = rangos): Tema {
  const hoy = (fecha.getMonth() + 1) * 100 + fecha.getDate();
  for (const { tema, desde, hasta } of lista) {
    const inicio = desde[0] * 100 + desde[1];
    const fin = hasta[0] * 100 + hasta[1];
    const dentro = inicio <= fin ? hoy >= inicio && hoy <= fin : hoy >= inicio || hoy <= fin;
    if (dentro) return tema;
  }
  return 'clasico';
}

/**
 * Colores de un tema en un modo. Se diseñaron en OKLCH (luz, croma y
 * tono) partiendo de los colores de los wireframes: cada tema tiñe sus
 * fondos con su propio tono en vez de usar negro o blanco puros, y todas
 * las parejas de texto y fondo pasan el contraste WCAG AA (lo revisa
 * tests/temas.test.ts).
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
  /** Segundo color del tema, para detalles (el rojo de Navidad, el dorado del Amor…) */
  acento2: string;
  /** Degradado del banner: de cielo1 (arriba) a cielo2 */
  cielo1: string;
  cielo2: string;
  /** Luz cálida para resplandores y halos */
  brillo: string;
}

type Temporada = Exclude<Tema, 'clasico'>;

export const paletas: Record<Temporada, { claro: Paleta; oscuro: Paleta }> = {
  navidad: {
    claro: {
      fondo: '#faf7ec',
      superficie: '#fffdf9',
      acento: '#0a693c',
      sobreAcento: '#ffffff',
      texto: '#0a281a',
      secundario: '#446352',
      borde: '#dfe0ca',
      promo: '#be2323',
      sobrePromo: '#ffffff',
      acento2: '#be2323',
      cielo1: '#daf6e9',
      cielo2: '#fdf6e4',
      brillo: '#e7bf4a',
    },
    oscuro: {
      fondo: '#02140d',
      superficie: '#012517',
      acento: '#4cb86a',
      sobreAcento: '#05160d',
      texto: '#eff6ee',
      secundario: '#aac6af',
      borde: '#183e2b',
      promo: '#cc3430',
      sobrePromo: '#ffffff',
      acento2: '#e6443d',
      cielo1: '#003025',
      cielo2: '#031527',
      brillo: '#f6d476',
    },
  },
  halloween: {
    claro: {
      fondo: '#fff5ea',
      superficie: '#fffdf8',
      acento: '#b84c00',
      sobreAcento: '#ffffff',
      texto: '#241737',
      secundario: '#635276',
      borde: '#efdac6',
      promo: '#3a2659',
      sobrePromo: '#ffffff',
      acento2: '#34871d',
      cielo1: '#fde2ce',
      cielo2: '#f5e9fe',
      brillo: '#f6922e',
    },
    oscuro: {
      fondo: '#10091a',
      superficie: '#211531',
      acento: '#f68622',
      sobreAcento: '#120c1c',
      texto: '#f3f0fb',
      secundario: '#c2b3d5',
      borde: '#3b2d4f',
      promo: '#f68622',
      sobrePromo: '#120c1c',
      acento2: '#98dc38',
      cielo1: '#2e194b',
      cielo2: '#20051c',
      brillo: '#ffa242',
    },
  },
  patrias: {
    claro: {
      fondo: '#f2f7fd',
      superficie: '#fcfeff',
      acento: '#133796',
      sobreAcento: '#ffffff',
      texto: '#0e1e47',
      secundario: '#485b7d',
      borde: '#d1dff2',
      promo: '#c90d23',
      sobrePromo: '#ffffff',
      acento2: '#c90d23',
      cielo1: '#dcedff',
      cielo2: '#fff0ef',
      brillo: '#e7b643',
    },
    oscuro: {
      fondo: '#060e23',
      superficie: '#0c1b41',
      acento: '#d4212d',
      sobreAcento: '#ffffff',
      texto: '#eff4fc',
      secundario: '#abbfdf',
      borde: '#233661',
      promo: '#d4212d',
      sobrePromo: '#ffffff',
      acento2: '#4e82e5',
      cielo1: '#0d225e',
      cielo2: '#100c2a',
      brillo: '#f2c86c',
    },
  },
  amor: {
    claro: {
      fondo: '#fff3f4',
      superficie: '#fffcfd',
      acento: '#b51446',
      sobreAcento: '#ffffff',
      texto: '#3f121c',
      secundario: '#7b4f56',
      borde: '#f8d8dc',
      promo: '#b51446',
      sobrePromo: '#ffffff',
      acento2: '#ad7c2f',
      cielo1: '#ffe1e5',
      cielo2: '#ffecfa',
      brillo: '#fc93ac',
    },
    oscuro: {
      fondo: '#1b070c',
      superficie: '#321018',
      acento: '#d5305a',
      sobreAcento: '#ffffff',
      texto: '#fdf0f1',
      secundario: '#dcb1b6',
      borde: '#51262f',
      promo: '#d5305a',
      sobrePromo: '#ffffff',
      acento2: '#e3b667',
      cielo1: '#4b0f20',
      cielo2: '#24071c',
      brillo: '#ffa3ba',
    },
  },
  madre: {
    claro: {
      fondo: '#fff3f8',
      superficie: '#fffdfe',
      acento: '#a13567',
      sobreAcento: '#ffffff',
      texto: '#3a192d',
      secundario: '#735264',
      borde: '#f2dae4',
      promo: '#a13567',
      sobrePromo: '#ffffff',
      acento2: '#467748',
      cielo1: '#ffe7f1',
      cielo2: '#f6f0ff',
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
      cielo1: '#3a192d',
      cielo2: '#191127',
      brillo: '#ffc2da',
    },
  },
  padre: {
    claro: {
      fondo: '#faf7ec',
      superficie: '#fffef9',
      acento: '#005c64',
      sobreAcento: '#ffffff',
      texto: '#04262e',
      secundario: '#3d5e64',
      borde: '#e1dfcc',
      promo: '#b23b19',
      sobrePromo: '#ffffff',
      acento2: '#bb731b',
      cielo1: '#d1f3f6',
      cielo2: '#ffeacb',
      brillo: '#ffa44e',
    },
    oscuro: {
      fondo: '#021115',
      superficie: '#052327',
      acento: '#f0b13f',
      sobreAcento: '#001a20',
      texto: '#f7f3e9',
      secundario: '#a8c8ca',
      borde: '#1a3e43',
      promo: '#b84221',
      sobrePromo: '#ffffff',
      acento2: '#39abab',
      cielo1: '#00343f',
      cielo2: '#001924',
      brillo: '#ff9b50',
    },
  },
};

/** Variables de la página para un modo. El dorado de marca no se toca. */
function variables(p: Paleta): string {
  return [
    `--fondo:${p.fondo}`,
    `--superficie:${p.superficie}`,
    `--superficie-hundida:color-mix(in srgb,${p.superficie} 70%,${p.fondo})`,
    `--texto:${p.texto}`,
    `--texto-secundario:${p.secundario}`,
    `--borde:${p.borde}`,
    `--boton-fondo:${p.acento}`,
    `--boton-fondo-hover:color-mix(in srgb,${p.acento} 82%,#000)`,
    `--boton-texto:${p.sobreAcento}`,
    `--tema-acento:${p.acento}`,
    `--promo:${p.promo}`,
    `--sobre-promo:${p.sobrePromo}`,
    `--tema-acento-2:${p.acento2}`,
    `--tema-acento-suave:color-mix(in srgb,${p.acento} 16%,${p.superficie})`,
    `--tema-cielo-1:${p.cielo1}`,
    `--tema-cielo-2:${p.cielo2}`,
    `--tema-brillo:${p.brillo}`,
    `--hero-fondo-1:${p.cielo1}`,
    `--hero-fondo-2:${p.fondo}`,
  ].join(';');
}

/**
 * El encabezado y el pie quedan siempre oscuros (identidad de la tienda),
 * teñidos con la superficie oscura del tema para que el dorado contraste.
 */
function variablesEncabezado(p: Paleta): string {
  return [
    `--encabezado-fondo:${p.superficie}`,
    `--encabezado-borde:${p.borde}`,
    `--encabezado-secundario:${p.secundario}`,
    `--negro-elevado:color-mix(in srgb,${p.superficie} 80%,#fff 6%)`,
  ].join(';');
}

/** CSS de todas las temporadas: claro, oscuro elegido y oscuro del dispositivo. */
export function cssTemporadas(): string {
  const reglas: string[] = [];
  const oscuroDelSistema: string[] = [];
  for (const [tema, { claro, oscuro }] of Object.entries(paletas)) {
    const raiz = `:root[data-temporada='${tema}']`;
    reglas.push(`${raiz}{${variables(claro)};${variablesEncabezado(oscuro)}}`);
    reglas.push(`${raiz}[data-tema='oscuro']{${variables(oscuro)}}`);
    oscuroDelSistema.push(`${raiz}:not([data-tema='claro']){${variables(oscuro)}}`);
  }
  return `${reglas.join('')}@media (prefers-color-scheme:dark){${oscuroDelSistema.join('')}}`;
}

/** Días que faltan para una fecha (mes 1-12) desde hoy; 0 si es hoy. */
export function diasHasta(hoy: Date, mes: number, dia: number): number {
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  let meta = new Date(hoy.getFullYear(), mes - 1, dia);
  if (meta < inicio) meta = new Date(hoy.getFullYear() + 1, mes - 1, dia);
  return Math.round((meta.getTime() - inicio.getTime()) / 86_400_000);
}
