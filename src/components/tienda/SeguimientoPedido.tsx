/** Estado del pedido en tiempo real (wireframes PedidoRecibido y Seguimiento). */
import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { db } from '@/lib/firebase';
import { formatoColones } from '@/lib/modelo';
import { pasosDelPedido, type Pedido } from '@/lib/pedidos';
import { entrarDemo } from '@/lib/sesion';

export default function SeguimientoPedido({
  idioma,
  modoDemo,
}: {
  idioma: Idioma;
  modoDemo: boolean;
}) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [estadoCarga, setEstadoCarga] = useState<'cargando' | 'listo' | 'error'>('cargando');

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

      {modoDemo && pedido.estado === 'pendiente' && (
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
        </section>
      </div>
    </div>
  );
}
