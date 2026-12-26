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

/** La misma página en otro idioma: /es/admin/ → /en/admin/. */
export function rutaEnIdioma(url: URL, destino: Idioma): string {
  const partes = url.pathname.split('/');
  if (partes[1] && partes[1] in idiomas) partes[1] = destino;
  else partes.splice(1, 0, destino);
  return partes.join('/') || `/${destino}/`;
}

/** Rellena variables en un texto: formatear('Hola {n}', { n: 3 }) → 'Hola 3'. */
export function formatear(texto: string, valores: Record<string, string | number>): string {
  return texto.replace(/\{(\w+)\}/g, (_, clave: string) => String(valores[clave] ?? `{${clave}}`));
}
