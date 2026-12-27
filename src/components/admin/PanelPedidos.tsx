/**
 * Pedidos en tiempo real (wireframes AdminPedidos y AdminMovilPedidos):
 * cifras del día, filtros, tabla en computadora, tarjetas en el celular
 * y aviso sonoro de pedidos nuevos.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import { accionesDelPedido, rutaDetalle } from '@/lib/accionesPedido';
import { mensajeDeError } from '@/lib/errores';
import { formatoColones } from '@/lib/modelo';
import type { EstadoPedido, Pedido } from '@/lib/pedidos';
import { cambiarEstado, escucharPedidos, prepararSonido, sonarAviso } from '@/lib/pedidosEnVivo';
import { SinAcceso, sesionDelEquipo } from '@/lib/sesion';
import AccesoDenegado from './AccesoDenegado';

type Filtro = 'hoy' | 'porConfirmar' | 'enCamino' | 'entregados' | 'todos';
const FILTROS: Filtro[] = ['hoy', 'porConfirmar', 'enCamino', 'entregados', 'todos'];
const ESTADOS: Partial<Record<Filtro, EstadoPedido[]>> = {
  porConfirmar: ['pendiente'],
  enCamino: ['en_camino'],
  entregados: ['entregado'],
};

function inicioDeHoy(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function haceCuanto(pedido: Pedido, t: ReturnType<typeof usarTraducciones>): string {
  const min = Math.floor((Date.now() - pedido.creadoEn.toMillis()) / 60_000);
  return min < 1 ? t('admin.ahora') : formatear(t('admin.hace'), { n: min });
}

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  stockBajo: number;
}

export default function PanelPedidos({ idioma, modoDemo, stockBajo }: Props) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [sinAcceso, setSinAcceso] = useState<SinAcceso | null>(null);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('hoy');
  const [sonido, setSonido] = useState(false);
  const [nuevos, setNuevos] = useState(0);
  const conocidos = useRef<Set<string> | null>(null);
  const [, forzar] = useState(0);

  useEffect(() => {
    let dejar = () => {};
    void sesionDelEquipo(modoDemo, ['admin'])
      .then((usuario) => {
        dejar = escucharPedidos('admin', usuario.uid, modoDemo, setPedidos, () =>
          setError(t('admin.errorCarga')),
        );
      })
      .catch((e) => (e instanceof SinAcceso ? setSinAcceso(e) : setError(t('admin.errorCarga'))));
    const reloj = setInterval(() => forzar((n) => n + 1), 30_000);
    return () => {
      dejar();
      clearInterval(reloj);
    };
  }, [modoDemo]);

  // Aviso de pedido nuevo: sonido, contador y título de la pestaña
  useEffect(() => {
    if (!pedidos) return;
    const pendientes = pedidos.filter((p) => p.estado === 'pendiente');
    if (conocidos.current) {
      const llegaron = pendientes.filter((p) => !conocidos.current!.has(p.id)).length;
      if (llegaron > 0) {
        sonarAviso();
        setNuevos((n) => n + llegaron);
      }
    }
    conocidos.current = new Set(pedidos.map((p) => p.id));
    document.title = `${pendientes.length ? `(${pendientes.length}) ` : ''}${t('admin.titulo')} · ${t('marca.nombre')}`;
  }, [pedidos]);

  if (sinAcceso) return <AccesoDenegado idioma={idioma} correo={sinAcceso.correo} />;
  if (error) return <p class="aviso-error">{error}</p>;
  if (!pedidos) return <p class="aviso-vacio">{t('admin.cargando')}</p>;

  const deHoy = pedidos.filter((p) => p.creadoEn.toMillis() >= inicioDeHoy());
  const ventasHoy = deHoy.filter((p) => p.estado !== 'cancelado').reduce((s, p) => s + p.total, 0);
  const sinpe = pedidos.filter(
    (p) => p.pago.metodo === 'sinpe' && p.pago.estado === 'por_revisar',
  ).length;
  const lista = (f: Filtro) =>
    f === 'hoy'
      ? deHoy
      : f === 'todos'
        ? pedidos
        : pedidos.filter((p) => ESTADOS[f]!.includes(p.estado));
  const visibles = lista(filtro);
  const etiquetaFiltro: Record<Filtro, ClaveUI> = {
    hoy: 'admin.filtro.hoy',
    porConfirmar: 'admin.filtro.porConfirmar',
    enCamino: 'admin.filtro.enCamino',
    entregados: 'admin.filtro.entregados',
    todos: 'admin.filtro.todos',
  };

  return (
    <div class="panel">
      <div class="panel__titulo">
        <h1>{t('admin.titulo')}</h1>
        {nuevos > 0 ? (
          <button
            type="button"
            class="panel__aviso"
            onClick={() => {
              setNuevos(0);
              setFiltro('porConfirmar');
            }}
          >
            ● {formatear(t('admin.nuevos.n'), { n: nuevos })}
          </button>
        ) : (
          <button
            type="button"
            class="boton-borde"
            aria-pressed={sonido}
            onClick={() => {
              prepararSonido();
              sonarAviso();
              setSonido(true);
            }}
          >
            {sonido ? t('admin.sonido.activo') : t('admin.sonido.activar')}
          </button>
        )}
      </div>

      <dl class="panel__cifras">
        <div>
          <dt>{t('admin.kpi.pedidosHoy')}</dt>
          <dd>{deHoy.length}</dd>
        </div>
        <div>
          <dt>{t('admin.kpi.ventasHoy')}</dt>
          <dd>{c(ventasHoy)}</dd>
        </div>
        <div>
          <dt>{t('admin.kpi.sinpe')}</dt>
          <dd>{sinpe}</dd>
        </div>
        <div>
          <dt>{t('admin.kpi.stockBajo')}</dt>
          <dd>{formatear(t('admin.kpi.stockBajo.n'), { n: stockBajo })}</dd>
        </div>
      </dl>

      <div class="filtros-chips" role="tablist">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filtro === f}
            class={`chip-filtro${filtro === f ? ' chip-filtro--activo' : ''}`}
            onClick={() => setFiltro(f)}
          >
            {t(etiquetaFiltro[f])} <span>{lista(f).length}</span>
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <div class="aviso-vacio">
          <p>{t('admin.vacio')}</p>
          {modoDemo && (
            <>
              <p>{t('admin.vacio.demo')}</p>
              <a href={`/${idioma}/tienda/`} target="_blank" class="boton-principal-grande">
                {t('admin.irTienda')}
              </a>
            </>
          )}
        </div>
      ) : (
        <>
          <table class="tabla-pedidos">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{t('admin.col.cliente')}</th>
                <th scope="col">{t('admin.col.tipo')}</th>
                <th scope="col">{t('admin.col.pago')}</th>
                <th scope="col">{t('admin.col.total')}</th>
                <th scope="col">{t('admin.col.repartidor')}</th>
                <th scope="col">{t('admin.col.estado')}</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr key={p.id} class={p.estado === 'pendiente' ? 'fila-nueva' : ''}>
                  <td>
                    <a href={rutaDetalle(idioma, p.id)} class="pedido-admin__numero">
                      #{p.numero}
                    </a>
                  </td>
                  <td>
                    {p.cliente.nombre}
                    <small>
                      {p.entrega.distanciaKm !== null ? ` · ${p.entrega.distanciaKm} km` : ''} ·{' '}
                      {haceCuanto(p, t)}
                    </small>
                  </td>
                  <td>
                    {t(p.entrega.modo === 'domicilio' ? 'carrito.domicilio' : 'carrito.retiro')}
                  </td>
                  <td>
                    <span class={`chip chip--pago-${p.pago.estado}`}>
                      {t(`pago.${p.pago.metodo}` as ClaveUI)}
                    </span>
                  </td>
                  <td>
                    <strong>{c(p.total)}</strong>
                  </td>
                  <td>
                    {p.entrega.modo === 'retiro'
                      ? '—'
                      : p.repartidorUid
                        ? modoDemo
                          ? t('detalle.motoDemo')
                          : p.repartidorUid
                        : t('admin.sinMoto')}
                  </td>
                  <td>
                    <span class={`chip chip--${p.estado}`}>
                      {t(`estado.${p.estado}` as ClaveUI)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul class="tarjetas-pedidos" role="list">
            {visibles.map((p) => (
              <li key={p.id}>
                <TarjetaMovil pedido={p} idioma={idioma} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function TarjetaMovil({ pedido: p, idioma }: { pedido: Pedido; idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const principal = accionesDelPedido(p).find((a) => a.principal && a.accion !== 'entregar');

  async function hacer(accion: string) {
    setOcupado(true);
    setError('');
    try {
      await cambiarEstado(p.id, accion);
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <article class={`pedido-admin pedido-admin--${p.estado} tarjeta-pedido`}>
      <div class="tarjeta-pedido__fila">
        <strong>
          #{p.numero} · {p.cliente.nombre}
        </strong>
        <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
      </div>
      <p class="tarjeta-pedido__desc">
        {t(p.entrega.modo === 'domicilio' ? 'carrito.domicilio' : 'carrito.retiro')} ·{' '}
        {t(`pago.${p.pago.metodo}` as ClaveUI)} · {t(`pagoEstado.${p.pago.estado}` as ClaveUI)}
      </p>
      <div class="tarjeta-pedido__fila">
        <strong class="tarjeta-pedido__total">{formatoColones(p.total, idioma)}</strong>
        <small>{haceCuanto(p, t)}</small>
      </div>
      {error && (
        <p class="aviso-error" role="alert">
          {error}
        </p>
      )}
      <div class="tarjeta-pedido__acciones">
        <a href={rutaDetalle(idioma, p.id)} class="boton-borde">
          {t('admin.ver')}
        </a>
        {principal && (
          <button
            type="button"
            class="boton-principal-grande"
            disabled={ocupado}
            onClick={() => hacer(principal.accion)}
          >
            {ocupado ? t('accion.enviando') : t(principal.clave)}
          </button>
        )}
      </div>
    </article>
  );
}
