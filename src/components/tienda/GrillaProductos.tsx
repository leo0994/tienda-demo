import type { Idioma } from '@/i18n/ui';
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
      {productos.map((p) => (
        <li key={p.id}>
          <TarjetaProducto producto={p} idioma={idioma} />
        </li>
      ))}
    </ul>
  );
}
