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

/** Colores de un tema en un modo (nombres como en los wireframes). */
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
}

type Temporada = Exclude<Tema, 'clasico'>;

export const paletas: Record<Temporada, { claro: Paleta; oscuro: Paleta }> = {
  navidad: {
    claro: {
      fondo: '#fbf8f1',
      superficie: '#ffffff',
      acento: '#1d5c3a',
      sobreAcento: '#ffffff',
      texto: '#13261b',
      secundario: '#5b6e62',
      borde: '#e6dcc6',
      promo: '#b3261e',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#163021',
      acento: '#3f9a62',
      sobreAcento: '#111111',
      texto: '#f7f5f0',
      secundario: '#a9c2b2',
      borde: '#264530',
      promo: '#b3261e',
      sobrePromo: '#ffffff',
    },
  },
  halloween: {
    claro: {
      fondo: '#fff7ef',
      superficie: '#ffffff',
      acento: '#a84a08',
      sobreAcento: '#ffffff',
      texto: '#241a2b',
      secundario: '#6b5a72',
      borde: '#efd8c2',
      promo: '#3b2347',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#22172a',
      acento: '#e8761c',
      sobreAcento: '#111111',
      texto: '#f7f5f0',
      secundario: '#b9a9c2',
      borde: '#3a2a40',
      promo: '#e8761c',
      sobrePromo: '#111111',
    },
  },
  patrias: {
    claro: {
      fondo: '#f6f8fc',
      superficie: '#ffffff',
      acento: '#002b7f',
      sobreAcento: '#ffffff',
      texto: '#0b1430',
      secundario: '#56607a',
      borde: '#d6deef',
      promo: '#c8102e',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#14204a',
      acento: '#d8263a',
      sobreAcento: '#ffffff',
      texto: '#f5f7fb',
      secundario: '#a8b4d6',
      borde: '#24336a',
      promo: '#d8263a',
      sobrePromo: '#ffffff',
    },
  },
  amor: {
    claro: {
      fondo: '#fff4f5',
      superficie: '#ffffff',
      acento: '#b8233a',
      sobreAcento: '#ffffff',
      texto: '#3a121b',
      secundario: '#7d5560',
      borde: '#f5d3d8',
      promo: '#b8233a',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#2a141c',
      acento: '#e0435d',
      sobreAcento: '#ffffff',
      texto: '#fbf1f3',
      secundario: '#c9a3ad',
      borde: '#43222c',
      promo: '#e0435d',
      sobrePromo: '#ffffff',
    },
  },
  madre: {
    claro: {
      fondo: '#fff5f8',
      superficie: '#ffffff',
      acento: '#a83a62',
      sobreAcento: '#ffffff',
      texto: '#3a1f2b',
      secundario: '#7a5a67',
      borde: '#f3d7e1',
      promo: '#a83a62',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#2b1c25',
      acento: '#e89ab4',
      sobreAcento: '#1c1218',
      texto: '#fbf2f5',
      secundario: '#c7a9b6',
      borde: '#44303b',
      promo: '#e89ab4',
      sobrePromo: '#1c1218',
    },
  },
  padre: {
    claro: {
      fondo: '#f6f1e9',
      superficie: '#ffffff',
      acento: '#8a4f1d',
      sobreAcento: '#ffffff',
      texto: '#22180f',
      secundario: '#6b5a48',
      borde: '#e3d6c4',
      promo: '#1f3a5f',
      sobrePromo: '#ffffff',
    },
    oscuro: {
      fondo: '#0d0907',
      superficie: '#1c1612',
      acento: '#c8873a',
      sobreAcento: '#111111',
      texto: '#f4ede4',
      secundario: '#b9a894',
      borde: '#3a2e24',
      promo: '#24405f',
      sobrePromo: '#ffffff',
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
    `--hero-fondo-1:color-mix(in srgb,${p.acento} 10%,${p.superficie})`,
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
