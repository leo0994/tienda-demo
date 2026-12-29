/**
 * Video del banner del tema activo.
 *
 *  - Crea el <video> solo para el tema que se ve; al cambiar de tema quita
 *    el anterior y corta su descarga.
 *  - Mientras carga (o si el navegador no deja reproducir) queda la imagen
 *    de respaldo, que es el primer cuadro: el cambio no se nota.
 *  - Se detiene fuera de pantalla y con la pestaña oculta.
 *  - Corre siempre. Solo queda la imagen fija si la persona pidió "reducir
 *    movimiento" en su sistema (marea a quien tiene problemas de equilibrio)
 *    o activó el "ahorro de datos" del navegador.
 */
import { archivosBanner } from '@/lib/temas';

let video: HTMLVideoElement | null = null;
let contenedor: HTMLElement | null = null;
let observador: IntersectionObserver | null = null;
let enPantalla = false;
let iniciado = false;

const raiz = document.documentElement;
const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
const activas = () =>
  !matchMedia('(prefers-reduced-motion: reduce)').matches && !conexion?.saveData;

function quitar() {
  observador?.disconnect();
  if (video) {
    video.pause();
    // Sin fuentes y con load() el navegador cancela lo que falte por bajar
    video.replaceChildren();
    video.removeAttribute('src');
    video.load();
    video.remove();
  }
  video = null;
  contenedor = null;
  enPantalla = false;
}

function ajustar() {
  if (!video) return;
  if (activas() && enPantalla && document.visibilityState === 'visible') {
    // Si el navegador no permite reproducir solo, queda la imagen
    video.play().catch(() => undefined);
  } else {
    video.pause();
  }
}

function montar() {
  const actual = [...document.querySelectorAll<HTMLElement>('[data-fondo-video]')].find(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0,
  );
  if (!actual) return quitar();
  if (actual === contenedor && (video || !activas())) return ajustar();
  quitar();
  contenedor = actual;
  // Imagen fija: el video ni siquiera se descarga
  if (!activas()) return;

  const a = archivosBanner(actual.dataset.fondoVideo!);
  const movil = matchMedia('(max-width: 767px)').matches;
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.disablePictureInPicture = true;
  v.preload = 'auto';
  v.tabIndex = -1;
  v.className = 'fondo-video__video';
  for (const [src, type] of [
    [movil ? a.webmMovil : a.webm, 'video/webm'],
    [movil ? a.mp4Movil : a.mp4, 'video/mp4'],
  ] as const) {
    const s = document.createElement('source');
    s.src = src;
    s.type = type;
    v.append(s);
  }
  v.addEventListener('playing', () => v.classList.add('fondo-video__video--listo'), { once: true });
  actual.append(v);
  video = v;
  observador = new IntersectionObserver(([e]) => {
    enPantalla = e!.isIntersecting;
    ajustar();
  });
  observador.observe(actual);
}

export function iniciarFondoVideo(): void {
  if (iniciado) return;
  iniciado = true;
  new MutationObserver(montar).observe(raiz, {
    attributes: true,
    attributeFilter: ['data-temporada'],
  });
  document.addEventListener('visibilitychange', ajustar);
  montar();
}
