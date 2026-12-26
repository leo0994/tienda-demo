import { usarTraducciones } from '@/i18n/utils';
import type { Idioma } from '@/i18n/ui';
import { formatoColones, rangoDePrecio, type Presentacion, type Producto } from '@/lib/modelo';

/** Precio de una presentación, con el anterior tachado si hay oferta. */
export function PrecioPresentacion({
  presentacion,
  idioma,
  grande = false,
}: {
  presentacion: Presentacion;
  idioma: Idioma;
  grande?: boolean;
}) {
  const t = usarTraducciones(idioma);
  const { precio, precioOferta } = presentacion;
  return (
    <span class={`precio${grande ? ' precio--grande' : ''}`}>
      <span class="precio__actual">{formatoColones(precioOferta ?? precio, idioma)}</span>
      {precioOferta !== null && (
        <del class="precio__antes">
          <span class="solo-lectores">{t('producto.antes')}: </span>
          {formatoColones(precio, idioma)}
        </del>
      )}
    </span>
  );
}

/** Precio de una tarjeta: uno solo o "Desde ₡X" si hay varias presentaciones. */
export function PrecioProducto({ producto, idioma }: { producto: Producto; idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  if (producto.presentaciones.length === 1) {
    return <PrecioPresentacion presentacion={producto.presentaciones[0]!} idioma={idioma} />;
  }
  const { min, max } = rangoDePrecio(producto);
  return (
    <span class="precio">
      <span class="precio__desde">{t('producto.desde')}</span>{' '}
      <span class="precio__actual">{formatoColones(min, idioma)}</span>
      <span class="precio__rango"> – {formatoColones(max, idioma)}</span>
    </span>
  );
}
