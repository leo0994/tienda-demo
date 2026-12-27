/**
 * Panel de pedidos en tiempo real (alcance.md, administración): aviso
 * sonoro, revisión del SINPE, confirmación y cambios de estado.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { mensajeDeError } from '@/lib/errores';
import { auth } from '@/lib/firebase';
import { formatoColones } from '@/lib/modelo';
import type { EstadoPedido, Pedido } from '@/lib/pedidos';
import {
  cambiarEstado,
  enlacesRuta,
  escucharPedidos,
  prepararSonido,
  sonarAviso,
} from '@/lib/pedidosEnVivo';
import { entrarDemo } from '@/lib/sesion';

type Pestana = 'nuevos' | 'proceso' | 'terminados';
const GRUPOS: Record<Pestana, EstadoPedido[]> = {
  nuevos: ['pendiente'],
  proceso: ['confirmado', 'preparando', 'listo_retiro', 'en_camino'],
  terminados: ['entregado', 'no_entregado', 'cancelado'],
};

export default function PanelPedidos({ idioma, modoDemo }: { idioma: Idioma; modoDemo: boolean }) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState('');
  const [pestana, setPestana] = useState<Pestana>('nuevos');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [sonido, setSonido] = useState(false);
  const [aviso, setAviso] = useState(false);
  const conocidos = useRef<Set<string> | null>(null);
  const [, forzar] = useState(0);

  useEffect(() => {
    let dejar = () => {};
    void (modoDemo ? entrarDemo() : Promise.resolve(auth.currentUser))
      .then((usuario) => {
        if (!usuario) throw new Error('sin_sesion');
        dejar = escucharPedidos('admin', usuario.uid, modoDemo, setPedidos, () =>
          setError(t('admin.errorCarga')),
        );
      })
      .catch(() => setError(t('admin.errorCarga')));
    // Refrescar el "hace X min" cada medio minuto
    const reloj = setInterval(() => forzar((n) => n + 1), 30_000);
    return () => {
      dejar();
      clearInterval(reloj);
    };
  }, [modoDemo]);

  // Aviso de pedido nuevo: sonido, título de la pestaña y franja
  useEffect(() => {
    if (!pedidos) return;
    const pendientes = pedidos.filter((p) => p.estado === 'pendiente');
    if (conocidos.current) {
      const nuevos = pendientes.filter((p) => !conocidos.current!.has(p.id));
      if (nuevos.length > 0) {
        sonarAviso();
        setAviso(true);
        setPestana('nuevos');
        setTimeout(() => setAviso(false), 6000);
      }
    }
    conocidos.current = new Set(pedidos.map((p) => p.id));
    document.title = `${pendientes.length ? `(${pendientes.length}) ` : ''}${t('admin.titulo')} · Pulpería El Tico`;
  }, [pedidos]);

  function activarSonido() {
    prepararSonido();
    sonarAviso();
    setSonido(true);
  }

  if (error) return <p class="aviso-error">{error}</p>;
  if (!pedidos) return <p class="aviso-vacio">{t('admin.cargando')}</p>;

  const inicioDelDia = new Date();
  inicioDelDia.setHours(0, 0, 0, 0);
  const deHoy = pedidos.filter((p) => p.creadoEn.toMillis() >= inicioDelDia.getTime());
  const ventas = deHoy.filter((p) => p.estado !== 'cancelado').reduce((s, p) => s + p.total, 0);
  const visibles = pedidos.filter((p) => GRUPOS[pestana].includes(p.estado));
  const cuenta = (g: Pestana) => pedidos.filter((p) => GRUPOS[g].includes(p.estado)).length;

  return (
    <div class="panel">
      {aviso && (
        <p class="panel__aviso" role="alert">
          {t('admin.nuevo')}
        </p>
      )}
      <div class="panel__barra">
        <dl class="panel__cifras">
          <div>
            <dt>
              {t('admin.pedidos')} · {t('admin.hoy')}
            </dt>
            <dd>{deHoy.length}</dd>
          </div>
          <div>
            <dt>
              {t('admin.ventas')} · {t('admin.hoy')}
            </dt>
            <dd>{c(ventas)}</dd>
          </div>
          <div>
            <dt>{t('admin.porConfirmar')}</dt>
            <dd>{cuenta('nuevos')}</dd>
          </div>
        </dl>
        <button type="button" class="boton-borde" onClick={activarSonido} aria-pressed={sonido}>
          {sonido ? t('admin.sonido.activo') : t('admin.sonido.activar')}
        </button>
      </div>

      <div class="pestanas pestanas--tres" role="tablist">
        {(['nuevos', 'proceso', 'terminados'] as const).map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={pestana === g}
            class={`pestana${pestana === g ? ' pestana--activa' : ''}`}
            onClick={() => setPestana(g)}
          >
            {t(
              g === 'nuevos'
                ? 'admin.nuevos'
                : g === 'proceso'
                  ? 'admin.enProceso'
                  : 'admin.terminados',
            )}{' '}
            <span class="pestana__cuenta">{cuenta(g)}</span>
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <div class="aviso-vacio">
          <p>{t('admin.vacio')}</p>
          {modoDemo && pestana === 'nuevos' && (
            <>
              <p>{t('admin.vacio.demo')}</p>
              <a href={`/${idioma}/tienda/`} target="_blank" class="boton-principal-grande">
                {t('admin.irTienda')}
              </a>
            </>
          )}
        </div>
      ) : (
        <ul class="lista-pedidos" role="list">
          {visibles.map((p) => (
            <li key={p.id}>
              <TarjetaPedidoAdmin
                pedido={p}
                idioma={idioma}
                modoDemo={modoDemo}
                abierto={abierto === p.id}
                alAbrir={() => setAbierto(abierto === p.id ? null : p.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function haceCuanto(pedido: Pedido, t: ReturnType<typeof usarTraducciones>): string {
  const min = Math.floor((Date.now() - pedido.creadoEn.toMillis()) / 60_000);
  return min < 1 ? t('admin.ahora') : formatear(t('admin.hace'), { n: min });
}

function TarjetaPedidoAdmin({
  pedido: p,
  idioma,
  modoDemo,
  abierto,
  alAbrir,
}: {
  pedido: Pedido;
  idioma: Idioma;
  modoDemo: boolean;
  abierto: boolean;
  alAbrir: () => void;
}) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [comprobante, setComprobante] = useState(false);
  const [cedula, setCedula] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);

  async function hacer(accion: string, extra = {}) {
    setOcupado(true);
    setError('');
    try {
      await cambiarEstado(p.id, accion, extra);
      setConfirmarCancelar(false);
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  const domicilio = p.entrega.modo === 'domicilio';
  const acciones: { accion: string; etiqueta: ClaveUI; principal?: boolean }[] = [];
  if (p.estado === 'pendiente') {
    acciones.push({
      accion: 'confirmar',
      etiqueta: p.pago.metodo === 'sinpe' ? 'accion.confirmarSinpe' : 'accion.confirmar',
      principal: true,
    });
    if (p.pago.metodo === 'sinpe' && p.pago.estado === 'por_revisar') {
      acciones.push({ accion: 'rechazarPago', etiqueta: 'accion.rechazarPago' });
    }
  }
  if (p.estado === 'confirmado')
    acciones.push({ accion: 'preparar', etiqueta: 'accion.preparar', principal: true });
  if ((p.estado === 'confirmado' || p.estado === 'preparando') && domicilio) {
    acciones.push({
      accion: 'salir',
      etiqueta: 'accion.salir',
      principal: p.estado === 'preparando',
    });
  }
  if (p.estado === 'preparando' && !domicilio) {
    acciones.push({ accion: 'listo', etiqueta: 'accion.listo', principal: true });
  }
  if (p.estado === 'en_camino' || p.estado === 'listo_retiro') {
    acciones.push({ accion: 'entregar', etiqueta: 'accion.entregar', principal: true });
  }
  const cancelable = ['pendiente', 'confirmado', 'preparando', 'listo_retiro'].includes(p.estado);
  const ruta = p.entrega.ubicacion
    ? enlacesRuta(p.entrega.ubicacion.lat, p.entrega.ubicacion.lng)
    : null;

  return (
    <article class={`pedido-admin pedido-admin--${p.estado}`}>
      <button
        type="button"
        class="pedido-admin__cabecera"
        onClick={alAbrir}
        aria-expanded={abierto}
      >
        <span class="pedido-admin__numero">#{p.numero}</span>
        <span class="pedido-admin__cliente">
          {p.cliente.nombre}
          <small>
            {haceCuanto(p, t)} · {t(domicilio ? 'carrito.domicilio' : 'carrito.retiro')}
          </small>
        </span>
        <span class="pedido-admin__chips">
          <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
          <span class={`chip chip--pago-${p.pago.estado}`}>
            {t(`pago.${p.pago.metodo}` as ClaveUI)}
          </span>
        </span>
        <span class="pedido-admin__total">{c(p.total)}</span>
      </button>

      {abierto && (
        <div class="pedido-admin__detalle">
          <ul class="resumen__lineas" role="list">
            {p.lineas.map((l) => (
              <li key={l.codigoBarras}>
                <span>
                  {l.cantidad} × {textoEn(l.nombre, idioma)}
                  <small> · {textoEn(l.presentacion, idioma)}</small>
                </span>
                <span>{c(l.precioUnitario * l.cantidad)}</span>
              </li>
            ))}
            <li>
              <span>{t('carrito.envio')}</span>
              <span>{p.envio === 0 ? t('carrito.envio.gratis') : c(p.envio)}</span>
            </li>
          </ul>

          <div class="pedido-admin__datos">
            <p>
              <strong>{t('admin.cliente')}:</strong> {p.cliente.nombre} ·{' '}
              <a href={`tel:${p.cliente.telefono}`}>{p.cliente.telefono}</a>
            </p>
            {domicilio && (
              <p>
                <strong>{t('pedido.entrega')}:</strong> {p.entrega.distanciaKm} km
                {p.entrega.referencia && ` · ${p.entrega.referencia}`}
                {ruta && (
                  <>
                    {' · '}
                    <a href={ruta.osm} target="_blank" rel="noopener">
                      {t('admin.verMapa')}
                    </a>
                  </>
                )}
              </p>
            )}
            {domicilio && p.estado !== 'pendiente' && (
              <p>
                <strong>{t('admin.moto')}:</strong>{' '}
                {p.repartidorUid
                  ? modoDemo
                    ? t('admin.motoDemo')
                    : p.repartidorUid
                  : t('admin.sinMoto')}
              </p>
            )}
            <p>
              <strong>{t('pedido.pago')}:</strong> {t(`pago.${p.pago.metodo}` as ClaveUI)} ·{' '}
              {t(`pagoEstado.${p.pago.estado}` as ClaveUI)}
              {p.pago.comprobante && (
                <>
                  {' · '}
                  <button
                    type="button"
                    class="enlace-boton"
                    onClick={() => setComprobante(!comprobante)}
                  >
                    {t(comprobante ? 'admin.ocultarComprobante' : 'admin.verComprobante')}
                  </button>
                </>
              )}
            </p>
            {comprobante && p.pago.comprobante && (
              <img
                class="pedido-admin__comprobante"
                src={p.pago.comprobante}
                alt={t('admin.verComprobante')}
              />
            )}
            {p.llevaAlcohol && <p class="nota-alcohol">{t('repartidor.conAlcohol')}</p>}
          </div>

          {p.estado === 'en_camino' && p.llevaAlcohol && (
            <label class="casilla">
              <input
                type="checkbox"
                checked={cedula}
                onChange={(e) => setCedula(e.currentTarget.checked)}
              />
              {t('repartidor.cedula')}
            </label>
          )}

          {error && (
            <p class="aviso-error" role="alert">
              {error}
            </p>
          )}

          <div class="pedido-admin__acciones">
            {acciones.map((a) => (
              <button
                key={a.accion}
                type="button"
                class={a.principal ? 'boton-principal-grande' : 'boton-borde'}
                disabled={ocupado}
                onClick={() =>
                  hacer(a.accion, a.accion === 'entregar' ? { cedulaVerificada: cedula } : {})
                }
              >
                {ocupado ? t('accion.enviando') : t(a.etiqueta)}
              </button>
            ))}
            {cancelable &&
              (confirmarCancelar ? (
                <button
                  type="button"
                  class="boton-peligro"
                  disabled={ocupado}
                  onClick={() => hacer('cancelar', { motivo: 'admin' })}
                >
                  {t('accion.cancelar')} ✓
                </button>
              ) : (
                <button
                  type="button"
                  class="enlace-boton"
                  onClick={() => setConfirmarCancelar(true)}
                >
                  {t('accion.cancelar')}
                </button>
              ))}
          </div>
        </div>
      )}
    </article>
  );
}
