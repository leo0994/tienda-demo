import type { Idioma } from '@/i18n/ui';
import { productoVisible } from '@/lib/ajustesEnVivo';
import type { Producto } from '@/lib/modelo';
import TarjetaProducto from './TarjetaProducto';

export default function GrillaProductos({
  productos,
  idioma,
}: {
  productos: Producto[];
  idioma: Idioma;
}) {
  return (
    <ul class="grilla-productos" role="list">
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
