/**
 * Página del carrito (wireframe Carrito). Los totales aquí son una
 * estimación para el cliente: el total real lo calcula la Function
 * crearPedido en el servidor (CLAUDE.md, regla 1).
 */
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { cambiarCantidad, lineas, modoEntrega, vaciar } from '@/lib/carrito';
import { productoVisible } from '@/lib/ajustesEnVivo';
import { formatoColones, precioFinal, type ConfigTienda, type Producto } from '@/lib/modelo';
import ImagenProducto from './ImagenProducto';
import { rutaProducto } from './TarjetaProducto';

interface Props {
  productos: Producto[];
  entregas: ConfigTienda['entregas'];
  idioma: Idioma;
}

export default function CarritoVista({ productos, entregas, idioma }: Props) {
  const t = usarTraducciones(idioma);
  const c = (monto: number) => formatoColones(monto, idioma);
  const porCodigo = new Map(
    productos
      .map(productoVisible)
      .flatMap((p) => p.presentaciones.map((x) => [x.codigoBarras, { p, x }] as const)),
  );
  const filas = lineas.value.flatMap((l) => {
    const encontrado = porCodigo.get(l.codigoBarras);
    return encontrado ? [{ ...encontrado, cantidad: l.cantidad }] : [];
  });

  if (filas.length === 0) {
    return (
      <div class="carrito-vacio">
        <p>{t('carrito.vacio')}</p>
        <a href={`/${idioma}/tienda/`} class="boton-principal-grande">
          {t('carrito.seguir')}
        </a>
      </div>
    );
  }

  const subtotal = filas.reduce((s, f) => s + precioFinal(f.x) * f.cantidad, 0);
  const ahorro = filas.reduce((s, f) => s + (f.x.precio - precioFinal(f.x)) * f.cantidad, 0);
  // Entregas pausadas (wireframe EntregasPausadas): solo retiro en tienda
  if (entregas.pausadas && modoEntrega.value === 'domicilio') modoEntrega.value = 'retiro';
  const domicilio = modoEntrega.value === 'domicilio';
  const gratisDesde = entregas.envioGratisDesde;
  const tieneGratis = gratisDesde !== null && subtotal >= gratisDesde;
  const bajoMinimo = domicilio && subtotal < entregas.compraMinima;

  return (
    <div class="carrito">
      <div class="carrito__principal">
        {entregas.pausadas && (
          <div class="caja caja--alerta">
            <h2>{t('pausadas.titulo')}</h2>
            <p>{t('pausadas.texto')}</p>
          </div>
        )}
        <div class="pestanas" role="radiogroup" aria-label={t('carrito.envio')}>
          {(['domicilio', 'retiro'] as const).map((modo) => (
            <button
              key={modo}
              type="button"
              role="radio"
              aria-checked={modoEntrega.value === modo}
              class={`pestana${modoEntrega.value === modo ? ' pestana--activa' : ''}`}
              disabled={modo === 'domicilio' && entregas.pausadas}
              onClick={() => (modoEntrega.value = modo)}
            >
              {t(modo === 'domicilio' ? 'carrito.domicilio' : 'carrito.retiro')}
              {modo === 'domicilio' && entregas.pausadas && (
                <small> · {t('pausadas.noDisponible')}</small>
              )}
            </button>
          ))}
        </div>

        <ul class="carrito__lineas" role="list">
          {filas.map(({ p, x, cantidad }) => {
            const nombre = textoEn(p.nombre, idioma);
            return (
              <li key={x.codigoBarras} class="linea">
                <a href={rutaProducto(idioma, p.id)} class="linea__imagen" tabIndex={-1}>
                  <ImagenProducto producto={p} alt="" />
                </a>
                <div class="linea__info">
                  <a href={rutaProducto(idioma, p.id)} class="linea__nombre">
                    {nombre}
                  </a>
                  <span class="linea__pres">{textoEn(x.nombre, idioma)}</span>
                  <span class="linea__precio">{c(precioFinal(x) * cantidad)}</span>
                </div>
                <div class="contador contador--chico" role="group" aria-label={nombre}>
                  <button
                    type="button"
                    aria-label={t('producto.menos')}
                    onClick={() => cambiarCantidad(x.codigoBarras, cantidad - 1)}
                  >
                    −
                  </button>
                  <output>{cantidad}</output>
                  <button
                    type="button"
                    aria-label={t('producto.mas')}
                    onClick={() => cambiarCantidad(x.codigoBarras, cantidad + 1)}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  class="linea__quitar"
                  aria-label={`${t('carrito.quitar')}: ${nombre}`}
                  onClick={() => cambiarCantidad(x.codigoBarras, 0)}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>

        {domicilio && gratisDesde !== null && (
          <p class={`aviso-envio${tieneGratis ? ' aviso-envio--listo' : ''}`}>
            {tieneGratis
              ? t('carrito.gratisLogrado')
              : formatear(t('carrito.faltan'), { monto: c(gratisDesde - subtotal) })}
          </p>
        )}
        <button type="button" class="enlace-boton" onClick={vaciar}>
          {t('carrito.vaciar')}
        </button>
      </div>

      <aside class="resumen" aria-label={t('carrito.total')}>
        <dl>
          <div>
            <dt>{t('carrito.subtotal')}</dt>
            <dd>{c(subtotal)}</dd>
          </div>
          {ahorro > 0 && (
            <div class="resumen__ahorro">
              <dt>{t('carrito.ahorro')}</dt>
              <dd>−{c(ahorro)}</dd>
            </div>
          )}
          <div class="resumen__secundario">
            <dt>{t('carrito.envio')}</dt>
            <dd>
              {!domicilio
                ? t('carrito.envio.retiro')
                : tieneGratis
                  ? t('carrito.envio.gratis')
                  : t('carrito.envio.calcula')}
            </dd>
          </div>
          <div class="resumen__total">
            <dt>{t('carrito.total')}</dt>
            <dd>{c(subtotal)}</dd>
          </div>
        </dl>
        {bajoMinimo && (
          <p class="aviso-envio">
            {formatear(t('carrito.minimo'), { monto: c(entregas.compraMinima) })}
          </p>
        )}
        {bajoMinimo ? (
          <button type="button" class="boton-principal-grande" disabled>
            {t('carrito.continuar')}
          </button>
        ) : (
          <a href={`/${idioma}/tienda/checkout/`} class="boton-principal-grande">
            {t('carrito.continuar')}
          </a>
        )}
      </aside>
    </div>
  );
}
