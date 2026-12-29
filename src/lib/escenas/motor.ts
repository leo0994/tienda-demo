/**
 * Motor de las escenas de temporada.
 *
 * Cada tema tiene una escena: capas de SVG animadas con CSS y, cuando hace
 * falta algo que CSS no puede (cientos de partículas, fuegos artificiales),
 * un <canvas> con un efecto. Este motor se encarga de lo aburrido para que
 * cada efecto solo dibuje:
 *
 *  - Ajusta el canvas a su tamaño real y a la densidad de la pantalla.
 *  - Corre el ciclo de dibujo SOLO si la escena se ve: si el banner está
 *    fuera de pantalla, la pestaña está oculta o el tema no está activo,
 *    se detiene (no gasta batería).
 *  - Pausa también las animaciones CSS de la escena fuera de pantalla
 *    (atributo data-pausada en el banner).
 *  - Con "reducir movimiento" dibuja un solo cuadro quieto.
 *  - Borra las partículas donde está el texto (con borde suave), para que
 *    nada se mueva detrás de las letras.
 *  - Mueve las capas un poco con el mouse (paralaje): variables --px, --py.
 */

export interface Lienzo {
  ctx: CanvasRenderingContext2D;
  /** Ancho y alto en píxeles CSS (no de pantalla). */
  ancho: number;
  alto: number;
  /** Posición del puntero dentro del canvas, o null si no está encima. */
  puntero: { x: number; y: number } | null;
  /** Modo oscuro activo (para elegir colores). */
  oscuro: boolean;
  /** Toques o clics en la escena desde el último cuadro (el efecto los vacía). */
  toques: { x: number; y: number }[];
}

export interface Efecto {
  /** Se llama al montar y cada vez que cambia el tamaño. */
  preparar(l: Lienzo): void;
  /** Un cuadro: dt en segundos desde el anterior, t en segundos desde el inicio. */
  dibujar(l: Lienzo, dt: number, t: number): void;
}

export function sinMovimiento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function modoOscuro(): boolean {
  const tema = document.documentElement.dataset.tema;
  if (tema === 'oscuro') return true;
  if (tema === 'claro') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Número pseudoaleatorio entre a y b. */
export const azar = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Mancha del tamaño del texto con borde difuminado. Se dibuja una sola vez
 * y en cada cuadro solo se "resta" del canvas: es mucho más barato que una
 * máscara de CSS sobre toda la escena.
 */
function manchaDelTexto(banner: HTMLElement) {
  const texto = banner.querySelector<HTMLElement>('.banner-tema__texto');
  // En el celular la escena va arriba del texto: no hay nada que borrar
  if (!texto || !texto.offsetWidth || window.innerWidth < 768) return null;
  const borde = 54;
  const difuso = 34;
  const c = document.createElement('canvas');
  c.width = texto.offsetWidth + borde * 2;
  c.height = texto.offsetHeight + borde * 2;
  const g = c.getContext('2d')!;
  // Truco: se pinta fuera del canvas y solo cae adentro la sombra difusa
  g.shadowColor = '#000';
  g.shadowBlur = difuso;
  g.shadowOffsetX = c.width * 2;
  g.fillRect(difuso / 2 - c.width * 2, difuso / 2, c.width - difuso, c.height - difuso);
  return { c, x: texto.offsetLeft - borde, y: texto.offsetTop - borde };
}

/** Monta un efecto en un canvas. Devuelve una función para desmontarlo. */
export function montarEfecto(canvas: HTMLCanvasElement, efecto: Efecto): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const l: Lienzo = { ctx, ancho: 0, alto: 0, puntero: null, oscuro: modoOscuro(), toques: [] };
  let enPantalla = false;
  let cuadro = 0;
  let anterior = 0;
  let inicio = 0;
  const banner = canvas.closest<HTMLElement>('.banner-tema') ?? canvas.parentElement!;
  let mancha: ReturnType<typeof manchaDelTexto> = null;

  function dibujar(dt: number, t: number) {
    ctx!.clearRect(0, 0, l.ancho, l.alto);
    efecto.dibujar(l, dt, t);
    if (!mancha) return;
    ctx!.globalCompositeOperation = 'destination-out';
    ctx!.drawImage(mancha.c, mancha.x, mancha.y);
    ctx!.globalCompositeOperation = 'source-over';
  }

  function medir() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    // Máximo 2x: más densidad no se nota y cuesta el doble
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.ancho = r.width;
    l.alto = r.height;
    mancha = manchaDelTexto(banner);
    efecto.preparar(l);
    return true;
  }

  const visible = () =>
    enPantalla && document.visibilityState === 'visible' && canvas.offsetParent !== null;

  function paso(ahora: number) {
    if (!visible()) {
      cuadro = 0;
      return;
    }
    const dt = anterior ? Math.min((ahora - anterior) / 1000, 0.05) : 0;
    anterior = ahora;
    if (!inicio) inicio = ahora;
    dibujar(dt, (ahora - inicio) / 1000);
    cuadro = requestAnimationFrame(paso);
  }

  function revisar() {
    l.oscuro = modoOscuro();
    if (!l.ancho && !medir()) return;
    if (sinMovimiento()) {
      // Un cuadro quieto, sin ciclo
      dibujar(0, 0);
      return;
    }
    if (visible() && !cuadro) {
      anterior = 0;
      cuadro = requestAnimationFrame(paso);
    }
  }

  const io = new IntersectionObserver(([e]) => {
    enPantalla = e!.isIntersecting;
    revisar();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    if (medir()) revisar();
  });
  ro.observe(canvas);
  const mo = new MutationObserver(() => {
    // Cambió el tema o el modo: puede que la escena aparezca o desaparezca
    l.ancho = 0;
    revisar();
  });
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-temporada', 'data-tema'],
  });
  document.addEventListener('visibilitychange', revisar);

  const mover = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    l.puntero = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const salir = () => (l.puntero = null);
  // Un toque en la escena (no en un botón o enlace) se le pasa al efecto
  const tocar = (e: PointerEvent) => {
    if ((e.target as Element).closest('a, button, input, select, label')) return;
    const r = canvas.getBoundingClientRect();
    if (l.toques.length < 5) l.toques.push({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  banner.addEventListener('pointermove', mover);
  banner.addEventListener('pointerleave', salir);
  banner.addEventListener('pointerdown', tocar);

  return () => {
    cancelAnimationFrame(cuadro);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    document.removeEventListener('visibilitychange', revisar);
    banner.removeEventListener('pointermove', mover);
    banner.removeEventListener('pointerleave', salir);
    banner.removeEventListener('pointerdown', tocar);
  };
}

/**
 * Pausa las animaciones CSS de un banner cuando sale de pantalla y le da
 * paralaje con el mouse (--px y --py entre -1 y 1).
 */
export function vivificarBanner(banner: HTMLElement): void {
  if (banner.dataset.vivo) return;
  banner.dataset.vivo = 'si';

  // Dónde está el texto dentro del banner, para adornar a su alrededor.
  // offset* no cuenta las animaciones de entrada, así la medida es estable.
  const texto = banner.querySelector<HTMLElement>('.banner-tema__texto');
  if (texto) {
    const medirTexto = () => {
      banner.style.setProperty('--tx', `${texto.offsetLeft}px`);
      banner.style.setProperty('--ty', `${texto.offsetTop}px`);
      banner.style.setProperty('--tw', `${texto.offsetWidth}px`);
      banner.style.setProperty('--th', `${texto.offsetHeight}px`);
    };
    const mirar = new ResizeObserver(medirTexto);
    mirar.observe(texto);
    mirar.observe(banner);
  }
  new IntersectionObserver(([e]) => {
    if (e!.isIntersecting) delete banner.dataset.pausada;
    else banner.dataset.pausada = 'si';
  }).observe(banner);

  if (sinMovimiento() || !window.matchMedia('(pointer: fine)').matches) return;
  let pendiente = 0;
  banner.addEventListener('pointermove', (e) => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = 0;
      const r = banner.getBoundingClientRect();
      banner.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      banner.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
  });
  banner.addEventListener('pointerleave', () => {
    banner.style.setProperty('--px', '0');
    banner.style.setProperty('--py', '0');
  });
}
