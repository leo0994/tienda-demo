import type { Idioma } from '@/i18n/ui';
import { productoVisible } from '@/lib/ajustesEnVivo';
import type { Producto } from '@/lib/modelo';
import TarjetaProducto from './TarjetaProducto';

export default function GrillaProductos({
  productos,
  idioma,
  fila = false,
}: {
  productos: Producto[];
  idioma: Idioma;
  /** Una sola fila: en pantallas chicas se desliza de lado. */
  fila?: boolean;
}) {
  return (
    <ul class={`grilla-productos${fila ? ' grilla-productos--fila' : ''}`} role="list">
      {productos
        .filter((p) => productoVisible(p).activo)
        .map((p) => (
          <li key={p.id}>
            <TarjetaProducto producto={p} idioma={idioma} />
          </li>
        ))}
    </ul>
  );
}
