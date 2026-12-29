/**
 * Convierte el registro de temas (src/temas) en variables CSS. Los
 * componentes nunca preguntan qué tema está activo: usan las variables y
 * el atributo data-temporada de <html> decide cuánto valen.
 *
 * El dorado de marca (logo, nombre, línea del encabezado y precios) no lo
 * toca ningún tema.
 */
import { definiciones } from '@/temas/registro';
import type { DefinicionTema, Paleta } from '@/temas/tipos';

/**
 * El navegador guarda los videos 7 días (firebase.json). Subí este número al
 * cambiarlos: con otra dirección, los descarga de nuevo.
 */
export const VERSION_VIDEOS = 2;

/** Archivos del banner de un tema. Los produce scripts/videos. */
export const archivosBanner = (tema: string) => ({
  respaldo: `/temas/${tema}.webp?v=${VERSION_VIDEOS}`,
  webm: `/temas/${tema}.webm?v=${VERSION_VIDEOS}`,
  mp4: `/temas/${tema}.mp4?v=${VERSION_VIDEOS}`,
  webmMovil: `/temas/${tema}-movil.webm?v=${VERSION_VIDEOS}`,
  mp4Movil: `/temas/${tema}-movil.mp4?v=${VERSION_VIDEOS}`,
});

/** Colores de la página para un modo. */
function colores(p: Paleta): string {
  return [
    `--fondo:${p.fondo}`,
    `--superficie:${p.superficie}`,
    `--superficie-hundida:color-mix(in srgb,${p.superficie} 70%,${p.fondo})`,
    `--texto:${p.texto}`,
    `--texto-secundario:${p.secundario}`,
    `--borde:${p.borde}`,
    `--boton-fondo:${p.acento}`,
    `--boton-fondo-hover:color-mix(in srgb,${p.acento} 84%,${p.texto})`,
    `--boton-texto:${p.sobreAcento}`,
    `--tema-acento:${p.acento}`,
    `--promo:${p.promo}`,
    `--sobre-promo:${p.sobrePromo}`,
    `--tema-acento-2:${p.acento2}`,
    `--tema-cielo-1:${p.cielo1}`,
    `--tema-cielo-2:${p.cielo2}`,
    `--tema-brillo:${p.brillo}`,
    `--hero-fondo-1:${p.cielo1}`,
    `--hero-fondo-2:${p.fondo}`,
  ].join(';');
}

/** Letra, formas y sombras: no cambian entre claro y oscuro. */
function caracter(d: DefinicionTema): string {
  const { letra, forma } = d;
  return [
    `--tema-letra:${letra.familia}`,
    `--tema-letra-peso:${letra.peso}`,
    `--tema-letra-escala:${letra.escala ?? 1}`,
    `--tema-letra-caja:${letra.mayusculas ? 'uppercase' : 'none'}`,
    `--tema-letra-espaciado:${letra.espaciado ?? '0'}`,
    `--radio-chico:${Math.round(forma.radio * 0.6)}px`,
    `--radio:${forma.radio}px`,
    `--radio-grande:${Math.round(forma.radio * 1.4)}px`,
    `--radio-boton:${forma.boton}px`,
    `--tema-cinta:${d.cinta}`,
    `--tema-respaldo:url(${archivosBanner(d.id).respaldo})`,
  ].join(';');
}

/** Sombra teñida: en claro con el texto del tema, en oscuro con su luz. */
const sombra = (color: string, a: number) =>
  `--sombra:0 1px 2px color-mix(in srgb,${color} ${a}%,transparent),0 10px 28px -8px color-mix(in srgb,${color} ${a * 2}%,transparent)`;

/**
 * El encabezado y el pie quedan siempre oscuros (identidad de la tienda),
 * teñidos con la superficie oscura del tema para que el dorado contraste.
 */
function encabezado(p: Paleta): string {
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
  const ocultar: string[] = [];
  for (const d of definiciones) {
    const { claro, oscuro } = d.paleta;
    const raiz = `:root[data-temporada='${d.id}']`;
    const deNoche = `${colores(oscuro)};${sombra('#000000', 30)}`;
    reglas.push(
      `${raiz}{${colores(claro)};${encabezado(oscuro)};${caracter(d)};${sombra(claro.texto, 7)}}`,
      `${raiz}[data-tema='oscuro']{${deNoche}}`,
      // El banner es siempre una escena oscura: usa los colores de noche
      `${raiz} .banner-cine{${colores(oscuro)}}`,
    );
    oscuroDelSistema.push(`${raiz}:not([data-tema='claro']){${deNoche}}`);
    ocultar.push(`:root:not([data-temporada='${d.id}']) [data-solo-temporada='${d.id}']`);
  }
  ocultar.push(":root[data-temporada]:not([data-temporada='clasico']) [data-sin-temporada]");
  return [
    ...reglas,
    `@media (prefers-color-scheme:dark){${oscuroDelSistema.join('')}}`,
    `${ocultar.join(',')}{display:none!important}`,
  ].join('');
}
