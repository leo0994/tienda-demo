/**
 * Productos destacados del inicio. En temporada muestra la colección del
 * tema activo; en el clásico, los destacados de siempre. Es una sola isla
 * que escucha data-temporada, en vez de una lista por tema en el HTML.
 */
import { useEffect, useState } from 'preact/hooks';
import GrillaProductos from '@/components/tienda/GrillaProductos';
import type { Idioma } from '@/i18n/ui';
import type { Producto } from '@/lib/modelo';

interface Props {
  idioma: Idioma;
  /** Todos los productos que aparecen en alguna colección o en destacados. */
  productos: Producto[];
  destacados: string[];
  colecciones: Record<string, readonly string[]>;
}

export default function ColeccionTemporada({ idioma, productos, destacados, colecciones }: Props) {
  const [tema, setTema] = useState('clasico');
  useEffect(() => {
    const leer = () => setTema(document.documentElement.dataset.temporada ?? 'clasico');
    leer();
    const mo = new MutationObserver(leer);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-temporada'] });
    return () => mo.disconnect();
  }, []);
  const porId = new Map(productos.map((p) => [p.id, p]));
  const lista = (colecciones[tema] ?? destacados).flatMap((id) => porId.get(id) ?? []);
  return <GrillaProductos key={tema} productos={lista} idioma={idioma} />;
}
