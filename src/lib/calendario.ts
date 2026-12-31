/**
 * Calendario de los temas, siempre con la fecha de Costa Rica: un visitante
 * en España ve el mismo tema que uno en San José.
 *
 * Las fechas se comparan como números AAAAMMDD (20261231): sin horas ni
 * husos no hay sorpresas.
 */
import { domingosDeFutbol, futbolEnCasa, partidos, type Partido } from '@/datos/partidos';
import { definiciones, type Tema, type Temporada } from '@/temas/registro';
import type { Calendario, EventoMovil } from '@/temas/tipos';

export interface Rango {
  tema: Temporada;
  desde: number;
  hasta: number;
}

const numero = (f: Date) => (f.getFullYear() * 100 + f.getMonth() + 1) * 100 + f.getDate();
export const aFecha = (n: number) =>
  new Date(Math.floor(n / 10_000), (Math.floor(n / 100) % 100) - 1, n % 100);
const masDias = (f: Date, dias: number) =>
  new Date(f.getFullYear(), f.getMonth(), f.getDate() + dias);

/** La fecha y hora que marcan los relojes en Costa Rica (UTC-6, sin horario de verano). */
export function hoyEnCostaRica(ahora = new Date()): Date {
  const cr = new Date(ahora.getTime() - 6 * 3_600_000);
  return new Date(
    cr.getUTCFullYear(),
    cr.getUTCMonth(),
    cr.getUTCDate(),
    cr.getUTCHours(),
    cr.getUTCMinutes(),
    cr.getUTCSeconds(),
  );
}

/** Domingo de Pascua (algoritmo gregoriano anónimo de Meeus). */
export function pascua(anio: number): Date {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 19 * l) / 433);
  const mes = Math.floor((h + l - 7 * m + 90) / 25);
  const dia = (h + l - 7 * m + 33 * mes + 19) % 32;
  return new Date(anio, mes - 1, dia);
}

/** El n-ésimo día de la semana de un mes (diaSemana: 0 domingo … 6 sábado). */
function enesimo(anio: number, mes: number, diaSemana: number, n: number): Date {
  const primero = new Date(anio, mes - 1, 1).getDay();
  return new Date(anio, mes - 1, 1 + ((diaSemana - primero + 7) % 7) + (n - 1) * 7);
}

const eventos: Record<EventoMovil, (anio: number) => Date> = {
  pascua,
  // Tercer domingo de junio
  'dia-del-padre': (anio) => enesimo(anio, 6, 0, 3),
  // El día después del cuarto jueves de noviembre
  'black-friday': (anio) => masDias(enesimo(anio, 11, 4, 4), 1),
};

/** Las fechas de una regla cuando empieza en el año dado. */
export function rangoDelAnio(
  regla: Exclude<Calendario, { tipo: 'partidos' }>,
  anio: number,
): { desde: number; hasta: number } {
  if (regla.tipo === 'movil') {
    const dia = eventos[regla.evento](anio);
    return {
      desde: numero(masDias(dia, -regla.antes)),
      hasta: numero(masDias(dia, regla.despues)),
    };
  }
  const [m1, d1] = regla.desde;
  const [m2, d2] = regla.hasta;
  const cruza = m1 * 100 + d1 > m2 * 100 + d2;
  return {
    desde: (anio * 100 + m1) * 100 + d1,
    hasta: ((anio + (cruza ? 1 : 0)) * 100 + m2) * 100 + d2,
  };
}

/** Todos los rangos entre dos años, primero los de mayor prioridad. */
export function calendario(desdeAnio: number, hastaAnio: number): Rango[] {
  return [...definiciones]
    .sort((a, b) => b.prioridad - a.prioridad)
    .flatMap((d) => {
      const regla: Calendario | null = d.calendario;
      if (!regla) return [];
      if (regla.tipo === 'partidos')
        return Array.from({ length: hastaAnio - desdeAnio + 1 }, (_, i) =>
          partidosDelAnio(desdeAnio + i),
        )
          .flat()
          .map(fechaDePartido)
          .map((f) => ({
            tema: d.id,
            desde: numero(masDias(f, -regla.antes)),
            hasta: numero(f),
          }));
      return Array.from({ length: hastaAnio - desdeAnio + 1 }, (_, i) => ({
        tema: d.id,
        ...rangoDelAnio(regla, desdeAnio + i),
      }));
    });
}

/** Años que lleva resueltos cada página (ver reglasDePagina). */
const ANIOS = 60;

/**
 * El calendario en pocas letras, para el script que elige el tema antes de
 * pintar. Lo fijo va sin año (vale siempre); lo que cambia cada año (Pascua,
 * tercer domingo de junio, partidos) va resuelto para los próximos 60, como
 * [primer día, cuántos dura], en días desde 1970.
 */
export type ReglaDePagina =
  | { t: Temporada; f: [desde: number, hasta: number] }
  | { t: Temporada; d: [dia: number, dura: number][] };

export function reglasDePagina(anio = new Date().getFullYear()): ReglaDePagina[] {
  const dia = (n: number) => {
    const f = aFecha(n);
    return Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 86_400_000;
  };
  const rangos = calendario(anio - 1, anio + ANIOS);
  return [...definiciones]
    .sort((a, b) => b.prioridad - a.prioridad)
    .flatMap((d): ReglaDePagina[] => {
      const regla: Calendario | null = d.calendario;
      if (!regla) return [];
      if (regla.tipo === 'fijo') {
        const [[m1, d1], [m2, d2]] = [regla.desde, regla.hasta];
        return [{ t: d.id, f: [m1 * 100 + d1, m2 * 100 + d2] }];
      }
      return [
        {
          t: d.id,
          d: rangos
            .filter((r) => r.tema === d.id)
            .map((r) => [dia(r.desde), dia(r.hasta) - dia(r.desde)]),
        },
      ];
    });
}

/** El tema que corresponde a una fecha (con los días de Costa Rica). */
export function temaPorFecha(fecha: Date = hoyEnCostaRica()): Tema {
  const hoy = numero(fecha);
  const anio = fecha.getFullYear();
  return (
    calendario(anio - 1, anio).find((r) => hoy >= r.desde && hoy <= r.hasta)?.tema ?? 'clasico'
  );
}

/** El rango en curso o el siguiente de un tema; null si solo se activa a mano. */
export function proximoRango(tema: Tema, fecha: Date = hoyEnCostaRica()): Rango | null {
  const hoy = numero(fecha);
  const anio = fecha.getFullYear();
  return (
    calendario(anio - 1, anio + 1)
      .filter((r) => r.tema === tema && r.hasta >= hoy)
      .sort((a, b) => a.desde - b.desde)[0] ?? null
  );
}

function fechaDePartido(p: Partido): Date {
  const [anio, mes, dia] = p.fecha.split('-').map(Number) as [number, number, number];
  return new Date(anio, mes - 1, dia);
}

/** Los partidos cargados de ese año o, si no hay ninguno, los domingos de siempre. */
export function partidosDelAnio(anio: number): Partido[] {
  const cargados = partidos.filter((p) => p.fecha.startsWith(`${anio}-`));
  if (cargados.length) return cargados;
  return domingosDeFutbol.map(([mes, n]) => {
    const f = String(numero(enesimo(anio, mes, 0, n)));
    return {
      fecha: `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6)}`,
      nombre: futbolEnCasa,
    };
  });
}

/** El partido de hoy o el siguiente, con los días que faltan. */
export function proximoPartido(fecha: Date = hoyEnCostaRica()): {
  partido: Partido;
  dia: Date;
  faltan: number;
} {
  const inicio = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const anio = fecha.getFullYear();
  // Siempre hay uno: el año que viene también tiene los suyos
  return [...partidosDelAnio(anio), ...partidosDelAnio(anio + 1)]
    .map((partido) => {
      const dia = fechaDePartido(partido);
      return {
        partido,
        dia,
        faltan: Math.round((dia.getTime() - inicio.getTime()) / 86_400_000),
      };
    })
    .filter((p) => p.faltan >= 0)
    .sort((a, b) => a.faltan - b.faltan)[0]!;
}

/** Días que faltan para una fecha (mes 1-12) desde hoy; 0 si es hoy. */
export function diasHasta(hoy: Date, mes: number, dia: number): number {
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  let meta = new Date(hoy.getFullYear(), mes - 1, dia);
  if (meta < inicio) meta = new Date(hoy.getFullYear() + 1, mes - 1, dia);
  return Math.round((meta.getTime() - inicio.getTime()) / 86_400_000);
}
