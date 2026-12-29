/**
 * Registro de temas: la única lista que hay que tocar para agregar uno.
 *
 * 1. Creá `src/temas/mi-tema.ts` con un DefinicionTema (copiá uno parecido).
 * 2. Agregalo a esta lista.
 * 3. Poné su nombre en `src/i18n/ui.ts` (`temporada.mi-tema`).
 * 4. Producí su video con `scripts/videos` (docs/guias/temas.md).
 *
 * El selector, el calendario, el panel, el CSS y el banner salen de aquí.
 */
import { navidad } from './navidad';
import { halloween } from './halloween';
import { patrias } from './patrias';
import { amor } from './amor';
import { madre } from './madre';
import { padre } from './padre';
import { anioNuevo } from './anio-nuevo';
import { semanaSanta } from './semana-santa';
import { verano } from './verano';
import { futbol } from './futbol';
import { blackFriday } from './black-friday';
import { clases } from './clases';
import { nino } from './nino';
import { lluvia } from './lluvia';
import type { DefinicionTema } from './tipos';

export const definiciones = [
  navidad,
  halloween,
  patrias,
  amor,
  madre,
  padre,
  anioNuevo,
  semanaSanta,
  verano,
  futbol,
  blackFriday,
  clases,
  nino,
  lluvia,
] as const;

export type Temporada = (typeof definiciones)[number]['id'];
export type Tema = 'clasico' | Temporada;

/** Todos los temas, con el clásico primero (el que queda fuera de temporada). */
export const temas: readonly Tema[] = ['clasico', ...definiciones.map((d) => d.id)];

const porId = new Map<string, DefinicionTema>(definiciones.map((d) => [d.id, d]));
export const definicionDe = (id: Temporada): DefinicionTema => porId.get(id)!;
