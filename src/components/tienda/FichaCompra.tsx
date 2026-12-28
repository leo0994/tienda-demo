/** Selector de presentación, cantidad y "Agregar al carrito" de la ficha. */
import { volarAlCarrito } from '@/lib/animaciones';
import { useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { textoEn, usarTraducciones } from '@/i18n/utils';
import { agregar } from '@/lib/carrito';
import { productoVisible } from '@/lib/ajustesEnVivo';
import type { Producto } from '@/lib/modelo';
import { PrecioPresentacion } from './Precio';

export default function FichaCompra({
  producto: base,
  idioma,
}: {
  producto: Producto;
  idioma: Idioma;
}) {
  const t = usarTraducciones(idioma);
  const producto = productoVisible(base);
  const primera = producto.presentaciones.find((p) => p.disponible) ?? producto.presentaciones[0]!;
  const [codigo, setCodigo] = useState(primera.codigoBarras);
  const [cantidad, setCantidad] = useState(1);
  const [listo, setListo] = useState(false);
  const elegida = producto.presentaciones.find((p) => p.codigoBarras === codigo)!;
  const disponible = elegida.disponible && producto.activo;

  function alAgregar(e: MouseEvent) {
    agregar(producto.id, elegida.codigoBarras, cantidad);
    volarAlCarrito(e.currentTarget as Element);
    setListo(true);
  }

  return (
    <div class="ficha-compra">
      <div class="ficha-compra__precio">
        <PrecioPresentacion presentacion={elegida} idioma={idioma} grande />
        {elegida.precioOferta !== null && (
          <span class="insignia-producto insignia-producto--en-linea">{t('producto.oferta')}</span>
        )}
      </div>
      <p class={disponible ? 'estado-stock' : 'estado-stock estado-stock--no'}>
        {disponible ? t('producto.disponible') : t('producto.noDisponible')}
        {!disponible && producto.seccionIds[0] && (
          <>
            {' · '}
            <a href={`/${idioma}/tienda/seccion/${producto.seccionIds[0]}/`}>
              {t('producto.similares')}
            </a>
          </>
        )}
      </p>

      {producto.presentaciones.length > 1 && (
        <fieldset class="selector-presentacion">
          <legend>{t('producto.presentacion')}</legend>
          {producto.presentaciones.map((p) => (
            <label
              key={p.codigoBarras}
              class={`opcion-pres${p.codigoBarras === codigo ? ' opcion-pres--activa' : ''}${p.disponible ? '' : ' opcion-pres--agotada'}`}
            >
              <input
                type="radio"
                name="presentacion"
                value={p.codigoBarras}
                checked={p.codigoBarras === codigo}
                disabled={!p.disponible}
                onChange={() => {
                  setCodigo(p.codigoBarras);
                  setListo(false);
                }}
              />
              {textoEn(p.nombre, idioma)}
            </label>
          ))}
        </fieldset>
      )}

      <p class="ficha-compra__codigo">
        {t('producto.codigo')} {elegida.codigoBarras}
      </p>

      <div class="ficha-compra__acciones">
        <div class="contador" role="group" aria-label={t('producto.cantidad')}>
          <button
            type="button"
            aria-label={t('producto.menos')}
            onClick={() => setCantidad((n) => Math.max(1, n - 1))}
          >
            −
          </button>
          <output aria-live="polite">{cantidad}</output>
          <button
            type="button"
            aria-label={t('producto.mas')}
            onClick={() => setCantidad((n) => Math.min(99, n + 1))}
          >
            +
          </button>
        </div>
        <button
          type="button"
          class="boton-principal-grande"
          disabled={!disponible}
          onClick={alAgregar}
        >
          {disponible ? t('producto.agregarCarrito') : t('producto.agotado')}
        </button>
      </div>
      {listo && (
        <p class="ficha-compra__listo" role="status">
          ✓ {t('producto.agregado')} ·{' '}
          <a href={`/${idioma}/tienda/carrito/`}>{t('producto.verCarrito')}</a>
        </p>
      )}
    </div>
  );
}
