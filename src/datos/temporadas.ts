/**
 * Textos de los temas que la administración puede cambiar (Panel → Temas).
 * El contenido original de cada tema vive en su archivo de src/temas/; es
 * contenido del comercio, por eso va como { es, en }.
 *
 * Cada tarjeta y cada colección apunta a productos reales del catálogo: el
 * precio que se ve es el de ese producto, no uno inventado.
 */
import type { TextoBilingue } from '@/i18n/utils';
import { definicionDe, temas, type Temporada } from '@/temas/registro';
import type { ContenidoTemporada } from '@/temas/tipos';

export type { Temporada };

export const contenidoTemporadas = Object.fromEntries(
  temas
    .filter((t) => t !== 'clasico')
    .map((t): [Temporada, ContenidoTemporada] => [t, definicionDe(t).contenido]),
) as Record<Temporada, ContenidoTemporada>;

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
