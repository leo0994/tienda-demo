/**
 * Video del banner del tema activo.
 *
 *  - Crea el <video> solo para el tema que se ve; al cambiar de tema quita
 *    el anterior y corta su descarga.
 *  - Mientras carga (o si el navegador no deja reproducir) queda la imagen
 *    de respaldo, que es el primer cuadro: el cambio no se nota.
 *  - Se detiene fuera de pantalla y con la pestaña oculta.
 *  - Arranca pausado con "reducir movimiento" o "ahorro de datos", y el
 *    botón de pausa detiene también las demás animaciones de la tienda.
 *    La elección se guarda en localStorage ("animaciones").
 */
import { archivosBanner } from '@/lib/temas';

let video: HTMLVideoElement | null = null;
let contenedor: HTMLElement | null = null;
let observador: IntersectionObserver | null = null;
let enPantalla = false;
let iniciado = false;

const raiz = document.documentElement;
const activas = () => raiz.dataset.animaciones !== 'pausadas';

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
  // Pausado desde el inicio: ni siquiera se descarga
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

function etiquetar() {
  document.querySelectorAll<HTMLButtonElement>('[data-pausar-animaciones]').forEach((b) => {
    b.setAttribute(
      'aria-label',
      (activas() ? b.dataset.textoPausar : b.dataset.textoReproducir) ?? '',
    );
  });
}

export function iniciarFondoVideo(): void {
  if (iniciado) return;
  iniciado = true;
  document.querySelectorAll<HTMLButtonElement>('[data-pausar-animaciones]').forEach((b) =>
    b.addEventListener('click', () => {
      const valor = activas() ? 'pausadas' : 'activas';
      raiz.dataset.animaciones = valor;
      try {
        localStorage.setItem('animaciones', valor);
      } catch {
        // sin almacenamiento: vale solo para esta página
      }
    }),
  );
  new MutationObserver(() => {
    etiquetar();
    montar();
  }).observe(raiz, {
    attributes: true,
    attributeFilter: ['data-temporada', 'data-animaciones'],
  });
  document.addEventListener('visibilitychange', ajustar);
  etiquetar();
  montar();
}
