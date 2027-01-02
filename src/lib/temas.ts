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
  /** Miniatura de la escena, para listas de temas. */
  mini: `/temas/${tema}-mini.webp?v=${VERSION_VIDEOS}`,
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
    `--superficie-hundida:color-mix(in srgb,${p.texto} 4.5%,${p.superficie})`,
    `--texto:${p.texto}`,
    `--texto-secundario:${p.secundario}`,
    `--borde:${p.borde}`,
    `--boton-fondo:${p.acento}`,
    `--boton-fondo-hover:color-mix(in srgb,${p.acento} 84%,${p.texto})`,
    `--boton-texto:${p.sobreAcento}`,
    `--tema-acento:${p.acento}`,
    `--tema-acento-2:${p.acento2}`,
    `--promo:${p.promo}`,
    `--sobre-promo:${p.sobrePromo}`,
    `--cielo-1:${p.cielo1}`,
    `--cielo-2:${p.cielo2}`,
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
    `--tema-encuadre:${d.encuadre ?? '85%'}`,
    `--tema-respaldo:url(${archivosBanner(d.id).respaldo})`,
  ].join(';');
}

/** Sombra teñida: en claro con el texto del tema, en oscuro con su luz. */
const sombra = (color: string, a: number) =>
  `--sombra:0 1px 2px color-mix(in srgb,${color} ${a}%,transparent),0 10px 28px -8px color-mix(in srgb,${color} ${a * 2}%,transparent)`;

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
      `${raiz}{${colores(claro)};${caracter(d)};${sombra(claro.texto, 7)}}`,
      `${raiz}[data-tema='oscuro']{${deNoche}}`,
      // El banner es siempre una escena oscura: usa los colores de noche. El
      // pie también, sobre el "cielo" del tema.
      `${raiz} :is(.banner-cine,.pie){${colores(oscuro)}}`,
      `${raiz} :is(.pie,.mar){--fondo-pie:${oscuro.cielo1};--marca-texto:#d9b96e}`,
    );
    const { escenario, mapaDeNoche } = d as DefinicionTema;
    if (escenario)
      reglas.push(
        `${raiz} .escena{${colores(oscuro)};--escena-borde:${escenario.cielo[0]};--escena-cielo:linear-gradient(${escenario.cielo.join(',')});--escena-alto:var(--alto-escenario);--escena-aire:var(--espacio-7);margin-top:calc(var(--espacio-7) + 28px)}`,
        `${raiz} .escena + .franja-ofertas{margin-top:0}`,
      );
    if (mapaDeNoche)
      reglas.push(
        `${raiz} .mar{--mar-tono:#0a3d57;--mar-luz:#1d7f9c}`,
        `${raiz} .mar .pais--dia{display:none}`,
        `${raiz} .mar .pais--noche{display:block}`,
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
