import { idiomaPorDefecto, idiomas, ui, type ClaveUI, type Idioma } from './ui';

/** Lee el idioma del primer segmento de la URL (/es/..., /en/...). */
export function idiomaDesdeUrl(url: URL): Idioma {
  const [, segmento] = url.pathname.split('/');
  return segmento && segmento in idiomas ? (segmento as Idioma) : idiomaPorDefecto;
}

/** Devuelve una función `t` que traduce claves de la interfaz. */
export function usarTraducciones(idioma: Idioma) {
  return function t(clave: ClaveUI): string {
    return ui[idioma][clave] ?? ui[idiomaPorDefecto][clave];
  };
}

/** Texto de contenido guardado como { es, en }; si falta el inglés, usa el español. */
export type TextoBilingue = { es: string; en?: string };
export function textoEn(texto: TextoBilingue, idioma: Idioma): string {
  return (idioma === 'en' ? texto.en : texto.es) || texto.es;
}
