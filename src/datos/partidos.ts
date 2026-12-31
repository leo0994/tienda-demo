/**
 * Partidos que activan el tema Fútbol. El tema entra el día antes y se va
 * al terminar el día del partido; el banner anuncia cuál es y cuándo.
 *
 * Los nombres son del evento ("Clásico nacional"), no de los clubes: usar
 * el nombre o el escudo de un equipo para vender necesita su permiso.
 *
 * Fechas del Torneo de Clausura 2027 según Unafut (4 de diciembre de 2026).
 *
 * Los años que no están en la lista no se quedan sin fútbol: usan los
 * domingos de siempre (domingosDeFutbol) y el banner no nombra un partido.
 *
 * PENDIENTE: que el admin los edite en Panel → Temas (hoy se cambian aquí).
 * PENDIENTE: el repechaje de la Sele a la Copa Oro (marzo de 2027) no tiene
 * fecha confirmada; la gran final (25 y 29 de mayo) solo se juega si
 * hace falta.
 */
import type { TextoBilingue } from '@/i18n/utils';

export interface Partido {
  /** Fecha en Costa Rica, AAAA-MM-DD. */
  fecha: string;
  nombre: TextoBilingue;
}

/**
 * Para los años sin fechas cargadas: [mes, n-ésimo domingo]. Son los domingos
 * en que cayeron el arranque, los clásicos y la final del Clausura 2027.
 */
export const domingosDeFutbol: readonly (readonly [mes: number, n: number])[] = [
  [1, 3],
  [2, 4],
  [4, 3],
  [5, 4],
];
export const futbolEnCasa: TextoBilingue = { es: 'Fútbol en casa', en: 'Football at home' };

export const partidos: readonly Partido[] = [
  { fecha: '2027-01-17', nombre: { es: 'Arranca el Clausura', en: 'Clausura kick-off' } },
  { fecha: '2027-02-28', nombre: { es: 'Clásico nacional', en: 'National derby' } },
  { fecha: '2027-04-18', nombre: { es: 'Clásico nacional', en: 'National derby' } },
  { fecha: '2027-05-19', nombre: { es: 'Final, partido de ida', en: 'Final, first leg' } },
  { fecha: '2027-05-23', nombre: { es: 'Final, partido de vuelta', en: 'Final, second leg' } },
];
