import { useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { textoEn, usarTraducciones } from '@/i18n/utils';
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

export default function TarjetaProducto({ producto: base, idioma }: Props) {
  const t = usarTraducciones(idioma);
  // Con los cambios del admin de la demo, si los hay
  const producto = productoVisible(base);
  const [recienAgregado, setRecienAgregado] = useState(false);
  const nombre = textoEn(producto.nombre, idioma);
  const disponibles = producto.presentaciones.filter((p) => p.disponible);
  const agotado = disponibles.length === 0;
  const enOferta = producto.presentaciones.some((p) => p.precioOferta !== null);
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
          enOferta && <span class="insignia-producto">{t('producto.oferta')}</span>
        )}
      </a>
      <div class="tarjeta-producto__cuerpo">
        <h3 class="tarjeta-producto__nombre">
          <a href={ruta}>{nombre}</a>
        </h3>
        {unica && <p class="tarjeta-producto__pres">{textoEn(unica.nombre, idioma)}</p>}
        <PrecioProducto producto={producto} idioma={idioma} />
      </div>
      {agotado ? (
        <button type="button" class="boton-agregar" disabled>
          {t('producto.agotado')}
        </button>
      ) : unica ? (
        <button
          type="button"
          class={`boton-agregar${recienAgregado ? ' boton-agregar--listo' : ''}`}
          onClick={alAgregar}
          aria-label={`${t('producto.agregar')}: ${nombre}`}
        >
          {recienAgregado ? `✓ ${t('producto.agregado')}` : `+ ${t('producto.agregar')}`}
        </button>
      ) : (
        <a href={ruta} class="boton-agregar" aria-label={`${t('producto.elegir')}: ${nombre}`}>
          {t('producto.elegir')} ({producto.presentaciones.length})
        </a>
      )}
    </article>
  );
}
