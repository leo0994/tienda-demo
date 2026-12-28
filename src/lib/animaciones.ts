/**
 * Animaciones que necesitan JavaScript (las demás son CSS puro, en
 * src/styles/animaciones.css). Usan la Web Animations API: no hace falta
 * ninguna librería y el navegador las corre fuera del hilo principal.
 *
 * Todas revisan prefers-reduced-motion: si la persona pidió menos
 * movimiento, no se anima nada y la acción pasa igual.
 */

export function sinMovimiento(): boolean {
  return (
    typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Pequeño salto del botón del carrito (que haya cambiado la cantidad). */
export function saltarCarrito(): void {
  if (sinMovimiento()) return;
  const carrito = document.querySelector('.boton-carrito');
  carrito?.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.14) rotate(-4deg)' },
      { transform: 'scale(0.96)' },
      { transform: 'scale(1)' },
    ],
    { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' },
  );
}

/**
 * Una bolita sale del botón "Agregar" y cae en el carrito del encabezado
 * siguiendo una curva. Si el carrito no se ve (celular con scroll), solo
 * salta el botón.
 */
export function volarAlCarrito(origen: Element): void {
  if (sinMovimiento()) return;
  const carrito = document.querySelector('.boton-carrito');
  if (!carrito) return;
  const a = origen.getBoundingClientRect();
  const b = carrito.getBoundingClientRect();
  if (b.bottom < 0 || b.top > window.innerHeight) return saltarCarrito();

  const bolita = document.createElement('span');
  bolita.className = 'bolita-carrito';
  bolita.setAttribute('aria-hidden', 'true');
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - x0;
  const dy = b.top + b.height / 2 - y0;
  bolita.style.left = `${x0}px`;
  bolita.style.top = `${y0}px`;
  document.body.append(bolita);

  // Curva: sube un poco y luego cae en el carrito
  const vuelo = bolita.animate(
    [
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      {
        transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 80}px)) scale(1.1)`,
        opacity: 1,
        offset: 0.5,
      },
      {
        transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.4)`,
        opacity: 0.6,
      },
    ],
    { duration: 650, easing: 'cubic-bezier(.45,0,.55,1)' },
  );
  vuelo.onfinish = () => {
    bolita.remove();
    saltarCarrito();
  };
}
