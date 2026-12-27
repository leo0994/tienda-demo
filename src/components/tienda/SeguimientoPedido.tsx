/** Estado del pedido en tiempo real (wireframes PedidoRecibido y Seguimiento). */
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useEffect, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { volverAPedir } from '@/lib/carrito';
import { mensajeDeError } from '@/lib/errores';
import { db, functions } from '@/lib/firebase';
import { formatoColones, type Producto } from '@/lib/modelo';
import { disponibleEn } from './CuentaVista';
import { pasosDelPedido, type Pedido } from '@/lib/pedidos';
import { entrarDemo } from '@/lib/sesion';

export default function SeguimientoPedido({
  idioma,
  modoDemo,
  productos,
  whatsapp,
}: {
  idioma: Idioma;
  modoDemo: boolean;
  productos: Producto[];
  whatsapp: string;
}) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [estadoCarga, setEstadoCarga] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [cancelar, setCancelar] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) {
      setEstadoCarga('error');
      return;
    }
    let dejar = () => {};
    void (modoDemo ? entrarDemo() : Promise.resolve())
      .then(() => {
        dejar = onSnapshot(
          doc(db, 'pedidos', id),
          (d) => {
            if (!d.exists()) return setEstadoCarga('error');
            setPedido({ id: d.id, ...(d.data() as Omit<Pedido, 'id'>) });
            setEstadoCarga('listo');
          },
          () => setEstadoCarga('error'),
        );
      })
      .catch(() => setEstadoCarga('error'));
    return () => dejar();
  }, [modoDemo]);

  if (estadoCarga === 'cargando') return <p class="aviso-vacio">{t('pedido.cargando')}</p>;
  if (estadoCarga === 'error' || !pedido) {
    return <p class="aviso-vacio">{t('pedido.noEncontrado')}</p>;
  }

  const p = pedido;
  async function hacer(accion: string, extra = {}) {
    setOcupado(true);
    setError('');
    try {
      await httpsCallable(functions, 'accionCliente')({ pedidoId: p.id, accion, ...extra });
      setCancelar(false);
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }
  function repetir() {
    const r = volverAPedir(p.lineas, disponibleEn(productos));
    setAviso(
      t('cuenta.agregado') +
        (r.faltantes ? ` ${formatear(t('cuenta.algunosNo'), { n: r.faltantes })}` : ''),
    );
  }
  const rechazado = p.estado === 'pendiente' && p.pago.estado === 'rechazado';
  const ultimo = p.historial.at(-1);
  const canceladoPorCliente = ultimo?.nota === 'cliente';
  const enlaceWhatsapp = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`#${p.numero}`)}`;

  const pasos = pasosDelPedido(pedido.entrega.modo);
  const actual = pasos.indexOf(pedido.estado);
  const terminado = pedido.estado === 'cancelado' || pedido.estado === 'no_entregado';

  return (
    <div class="seguimiento">
      <div class="seguimiento__cabecera">
        <p class="seguimiento__gracias">{t('pedido.gracias')}</p>
        <h1>{formatear(t('pedido.numero'), { numero: pedido.numero })}</h1>
        <p class={`estado-pedido estado-pedido--${pedido.estado}`} aria-live="polite">
          {t(`estado.${pedido.estado}` as ClaveUI)}
        </p>
      </div>

      {!terminado && (
        <ol class="linea-tiempo">
          {pasos.map((paso, i) => (
            <li
              key={paso}
              class={i < actual ? 'hecho' : i === actual ? 'actual' : ''}
              aria-current={i === actual ? 'step' : undefined}
            >
              <span class="linea-tiempo__punto" aria-hidden="true">
                {i < actual ? '✓' : i + 1}
              </span>
              {t(`estado.${paso}` as ClaveUI)}
            </li>
          ))}
        </ol>
      )}

      {error && (
        <p class="aviso-error" role="alert">
          {error}
        </p>
      )}
      {aviso && (
        <p class="aviso-envio aviso-envio--listo" role="status">
          {aviso} <a href={`/${idioma}/tienda/carrito/`}>{t('producto.verCarrito')}</a>
        </p>
      )}

      {rechazado && (
        <section class="caja caja--alerta">
          <h2>{t('pedido.rechazado.titulo')}</h2>
          <p>{t('pedido.rechazado.texto')}</p>
          <div class="detalle-admin__pago">
            <button
              type="button"
              class="boton-principal-grande"
              disabled={ocupado}
              onClick={() =>
                hacer('reenviarComprobante', { comprobante: '/demo/comprobante-sinpe.svg' })
              }
            >
              {t('pedido.rechazado.otro')}
            </button>
            <button
              type="button"
              class="boton-borde"
              disabled={ocupado}
              onClick={() => hacer('pagarAlRecibir')}
            >
              {t(
                p.entrega.modo === 'domicilio'
                  ? 'pedido.rechazado.alRecibir'
                  : 'pedido.rechazado.alRetirar',
              )}
            </button>
          </div>
          {modoDemo && <small class="ficha__descripcion">{t('pago.sinpe.demo')}</small>}
        </section>
      )}

      {p.estado === 'cancelado' && (
        <section class="caja caja--alerta">
          <h2>{t('pedido.cancelado.titulo')}</h2>
          <p>
            {t(canceladoPorCliente ? 'pedido.cancelado.porCliente' : 'pedido.cancelado.porTienda')}
          </p>
          {p.pago.metodo === 'sinpe' && (
            <p class="ficha__descripcion">{t('pedido.cancelado.sinpe')}</p>
          )}
        </section>
      )}

      {p.estado === 'no_entregado' && (
        <section class="caja caja--alerta">
          <h2>{t('estado.no_entregado')}</h2>
          <p>{t('pedido.noEntregado.texto')}</p>
          {ultimo?.nota && (
            <p class="ficha__descripcion">{t(`motivo.${ultimo.nota}` as ClaveUI) ?? ultimo.nota}</p>
          )}
        </section>
      )}

      {modoDemo && pedido.estado === 'pendiente' && !rechazado && (
        <div class="aviso-envio seguimiento__demo">
          <p>{t('pedido.demo')}</p>
          <a href={`/${idioma}/admin/`} target="_blank" class="boton-principal-grande">
            {t('pedido.abrirPanel')}
          </a>
        </div>
      )}

      <div class="seguimiento__datos">
        <section>
          <h2>{t('pedido.detalle')}</h2>
          <ul class="resumen__lineas" role="list">
            {pedido.lineas.map((l) => (
              <li key={l.codigoBarras}>
                <span>
                  {l.cantidad} × {textoEn(l.nombre, idioma)}
                  <small> · {textoEn(l.presentacion, idioma)}</small>
                </span>
                <span>{c(l.precioUnitario * l.cantidad)}</span>
              </li>
            ))}
          </ul>
          <dl class="seguimiento__totales">
            <div>
              <dt>{t('carrito.subtotal')}</dt>
              <dd>{c(pedido.subtotal)}</dd>
            </div>
            <div>
              <dt>{t('carrito.envio')}</dt>
              <dd>{pedido.envio === 0 ? t('carrito.envio.gratis') : c(pedido.envio)}</dd>
            </div>
            <div class="resumen__total">
              <dt>{t('checkout.total')}</dt>
              <dd>{c(pedido.total)}</dd>
            </div>
          </dl>
        </section>
        <section>
          <h2>{t('pedido.entrega')}</h2>
          <p>
            {t(pedido.entrega.modo === 'domicilio' ? 'carrito.domicilio' : 'carrito.retiro')}
            {pedido.entrega.distanciaKm !== null && ` · ${pedido.entrega.distanciaKm} km`}
          </p>
          {pedido.entrega.referencia && (
            <p class="ficha__descripcion">{pedido.entrega.referencia}</p>
          )}
          <h2>{t('pedido.pago')}</h2>
          <p>
            {t(`pago.${pedido.pago.metodo}` as ClaveUI)} ·{' '}
            {t(`pagoEstado.${pedido.pago.estado}` as ClaveUI)}
          </p>
          {pedido.llevaAlcohol && <p class="nota-alcohol">{t('producto.alcohol')}</p>}
          {pedido.entregaParcial && <p class="aviso-envio">{t('pedido.parcialSinAlcohol')}</p>}
        </section>
      </div>

      <div class="seguimiento__acciones">
        {['entregado', 'cancelado', 'no_entregado'].includes(p.estado) && (
          <button type="button" class="boton-principal-grande" onClick={repetir}>
            {t(p.estado === 'entregado' ? 'cuenta.volverPedir' : 'pedido.volverPedir')}
          </button>
        )}
        {p.estado === 'pendiente' &&
          (cancelar ? (
            <button
              type="button"
              class="boton-peligro"
              disabled={ocupado}
              onClick={() => hacer('cancelar')}
            >
              {t('pedido.cancelarConfirmar')}
            </button>
          ) : (
            <button type="button" class="enlace-boton" onClick={() => setCancelar(true)}>
              {t('pedido.cancelar')}
            </button>
          ))}
        <a href={enlaceWhatsapp} target="_blank" rel="noopener" class="enlace-boton">
          {t('pedido.whatsapp')}
        </a>
      </div>
    </div>
  );
}
