/**
 * Temas de temporada. Cambian fondos, botones e ilustraciones; el color
 * de marca (logo, nombre, línea del encabezado, precios) queda fijo.
 * Los colores viven en src/styles/temas.css.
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
  { tema: 'halloween', desde: [10, 15], hasta: [10, 31] },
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
