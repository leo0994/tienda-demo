import { useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { volarAlCarrito } from '@/lib/animaciones';
import { agregar } from '@/lib/carrito';
import { productoVisible } from '@/lib/ajustesEnVivo';
import type { Producto } from '@/lib/modelo';
import ImagenProducto from './ImagenProducto';
import { PrecioProducto } from './Precio';

interface Props {
  producto: Producto;
  idioma: Idioma;
}

export function rutaProducto(idioma: Idioma, id: string): string {
  return `/${idioma}/tienda/producto/${id}/`;
}

function Trazo({ d }: { d: string }) {
  return (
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
      <path d={d} />
    </svg>
  );
}

export default function TarjetaProducto({ producto: base, idioma }: Props) {
  const t = usarTraducciones(idioma);
  // Con los cambios del admin de la demo, si los hay
  const producto = productoVisible(base);
  const [recienAgregado, setRecienAgregado] = useState(false);
  const nombre = textoEn(producto.nombre, idioma);
  const disponibles = producto.presentaciones.filter((p) => p.disponible);
  const agotado = disponibles.length === 0;
  // El mayor descuento entre las presentaciones, en porcentaje
  const rebaja = Math.max(
    0,
    ...producto.presentaciones.map((p) =>
      p.precioOferta === null ? 0 : Math.round((1 - p.precioOferta / p.precio) * 100),
    ),
  );
  const unica = producto.presentaciones.length === 1 ? producto.presentaciones[0]! : null;
  const ruta = rutaProducto(idioma, producto.id);

  if (!producto.activo) return null;

  function alAgregar(e: MouseEvent) {
    if (!unica) return;
    agregar(producto.id, unica.codigoBarras);
    volarAlCarrito(e.currentTarget as Element);
    setRecienAgregado(true);
    setTimeout(() => setRecienAgregado(false), 1500);
  }

  return (
    <article class={`tarjeta-producto${agotado ? ' tarjeta-producto--agotado' : ''}`}>
      <a href={ruta} class="tarjeta-producto__imagen" tabIndex={-1} aria-hidden="true">
        <ImagenProducto producto={producto} alt="" />
        {agotado ? (
          <span class="insignia-producto insignia-producto--agotado">{t('producto.agotado')}</span>
        ) : (
          rebaja > 0 && <span class="insignia-producto">−{rebaja} %</span>
        )}
      </a>
      <div class="tarjeta-producto__cuerpo">
        <h3 class="tarjeta-producto__nombre">
          <a href={ruta}>{nombre}</a>
        </h3>
        <p class="tarjeta-producto__pres">
          {unica
            ? textoEn(unica.nombre, idioma)
            : formatear(t('producto.presentaciones'), { n: producto.presentaciones.length })}
        </p>
      </div>
      <div class="tarjeta-producto__pie">
        <PrecioProducto producto={producto} idioma={idioma} />
        {!agotado &&
          (unica ? (
            <button
              type="button"
              class={`boton-mas${recienAgregado ? ' boton-mas--listo' : ''}`}
              onClick={alAgregar}
              aria-label={`${t('producto.agregar')}: ${nombre}`}
              title={t('producto.agregar')}
            >
              <Trazo d={recienAgregado ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 5v14M5 12h14'} />
            </button>
          ) : (
            <a
              href={ruta}
              class="boton-mas boton-mas--elegir"
              aria-label={`${t('producto.elegir')}: ${nombre}`}
              title={t('producto.elegir')}
            >
              <Trazo d="M9 5l7 7-7 7" />
            </a>
          ))}
      </div>
    </article>
  );
}
