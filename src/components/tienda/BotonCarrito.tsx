/** Botón "Carrito (3)" del encabezado. Se actualiza solo con el signal. */
import type { Idioma } from '@/i18n/ui';
import { usarTraducciones } from '@/i18n/utils';
import { totalUnidades } from '@/lib/carrito';

export default function BotonCarrito({ idioma }: { idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  const n = totalUnidades.value;
  return (
    <a href={`/${idioma}/tienda/carrito/`} class="boton-carrito">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.7L20.5 8H6" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="17" cy="20" r="1.4" />
      </svg>
      <span class="boton-carrito__texto">{t('tienda.carrito')}</span>
      <span class="boton-carrito__cantidad" aria-live="polite">
        <span key={n} class={n > 0 ? 'boton-carrito__cantidad--salta' : undefined}>
          {n}
        </span>
      </span>
    </a>
  );
}
