/**
 * Cambio de tema con transición: el modo claro/oscuro o el tema de
 * temporada se revelan en un círculo que crece desde el botón que se tocó.
 *
 * Usa la View Transitions API: el navegador toma una "foto" de la página
 * antes del cambio, aplica el cambio y anima entre las dos. Donde no
 * existe (o con "reducir movimiento"), el cambio pasa directo.
 */
export function cambiarConTransicion(origen: Element | null, aplicar: () => void): void {
  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || quieto || !origen) {
    aplicar();
    return;
  }
  const r = origen.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  // El radio tiene que llegar hasta la esquina más lejana de la pantalla
  const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  raiz.classList.add('cambiando-tema');
  const transicion = document.startViewTransition(aplicar);
  transicion.ready
    .then(() =>
      raiz.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
        {
          duration: 650,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    )
    .catch(() => undefined);
  void transicion.finished.finally(() => raiz.classList.remove('cambiando-tema'));
}
