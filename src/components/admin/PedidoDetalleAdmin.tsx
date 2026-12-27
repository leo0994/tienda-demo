/**
 * Detalle de un pedido en el panel (wireframe AdminPedidoDetalle):
 * cliente y mapa, productos, notas internas, pago con comprobante,
 * moto asignada, historial y acciones.
 */
import { collection, doc, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { accionesDelPedido, sePuedeCancelar } from '@/lib/accionesPedido';
import { mensajeDeError } from '@/lib/errores';
import { db, functions } from '@/lib/firebase';
import { mapas, type MapaControlado } from '@/lib/mapas';
import { formatoColones } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { cambiarEstado, enlacesRuta } from '@/lib/pedidosEnVivo';
import { SinAcceso, sesionDelEquipo } from '@/lib/sesion';
import AccesoDenegado from './AccesoDenegado';

interface Nota {
  id: string;
  texto: string;
  en: Timestamp | null;
}

const hora = (ts: Timestamp | null | undefined, idioma: Idioma) =>
  ts
    ? ts.toDate().toLocaleTimeString(idioma === 'es' ? 'es-CR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

export default function PedidoDetalleAdmin({
  idioma,
  modoDemo,
}: {
  idioma: Idioma;
  modoDemo: boolean;
}) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [sinAcceso, setSinAcceso] = useState<SinAcceso | null>(null);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [nota, setNota] = useState('');
  const [cedula, setCedula] = useState(false);
  const [cancelar, setCancelar] = useState(false);
  const comprobante = useRef<HTMLDialogElement>(null);
  const contenedorMapa = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaControlado | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) return setEstado('error');
    const dejar: (() => void)[] = [];
    void sesionDelEquipo(modoDemo, ['admin'])
      .then(() => {
        dejar.push(
          onSnapshot(
            doc(db, 'pedidos', id),
            (d) => {
              if (!d.exists()) return setEstado('error');
              setPedido({ id: d.id, ...(d.data() as Omit<Pedido, 'id'>) });
              setEstado('listo');
            },
            () => setEstado('error'),
          ),
          onSnapshot(
            query(collection(db, 'pedidos', id, 'notas'), orderBy('en', 'asc')),
            (foto) =>
              setNotas(foto.docs.map((n) => ({ id: n.id, ...(n.data() as Omit<Nota, 'id'>) }))),
            () => undefined,
          ),
        );
      })
      .catch((e) => (e instanceof SinAcceso ? setSinAcceso(e) : setEstado('error')));
    return () => dejar.forEach((f) => f());
  }, [modoDemo]);

  // Mapa de solo lectura con el punto de entrega
  const ubicacion = pedido?.entrega.ubicacion;
  useEffect(() => {
    if (!ubicacion || mapa.current || !contenedorMapa.current) return;
    void mapas
      .mostrarMapa(contenedorMapa.current, { centro: ubicacion, soloLectura: true })
      .then((m) => (mapa.current = m));
    return () => {
      mapa.current?.destruir();
      mapa.current = null;
    };
  }, [ubicacion?.lat, ubicacion?.lng]);

  if (sinAcceso) return <AccesoDenegado idioma={idioma} correo={sinAcceso.correo} />;
  if (estado === 'cargando') return <p class="aviso-vacio">{t('admin.cargando')}</p>;
  if (estado === 'error' || !pedido) return <p class="aviso-vacio">{t('detalle.noEncontrado')}</p>;
  const p = pedido;

  async function hacer(accion: string, extra = {}) {
    setOcupado(true);
    setError('');
    try {
      await cambiarEstado(p.id, accion, extra);
      setCancelar(false);
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  async function agregarNota(evento: Event) {
    evento.preventDefault();
    if (!nota.trim()) return;
    setOcupado(true);
    try {
      await httpsCallable(functions, 'anotarPedido')({ pedidoId: p.id, texto: nota });
      setNota('');
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  const domicilio = p.entrega.modo === 'domicilio';
  const ruta = ubicacion ? enlacesRuta(ubicacion.lat, ubicacion.lng) : null;
  const acciones = accionesDelPedido(p).filter(
    (a) => !['confirmar', 'rechazarPago'].includes(a.accion) || p.pago.metodo !== 'sinpe',
  );
  const revisarSinpe = p.estado === 'pendiente' && p.pago.metodo === 'sinpe';

  return (
    <div class="detalle-admin">
      <div class="detalle-admin__cabecera">
        <div>
          <p class="migas">
            <a href={`/${idioma}/admin/`}>{t('admin.menu.pedidos')}</a> / #{p.numero}
          </p>
          <h1>
            {formatear(t('pedido.numero'), { numero: p.numero })}{' '}
            <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
            {p.pago.metodo === 'sinpe' && (
              <span class={`chip chip--pago-${p.pago.estado}`}>
                {t(`pagoEstado.${p.pago.estado}` as ClaveUI)}
              </span>
            )}
          </h1>
        </div>
        <div class="detalle-admin__botones">
          <button type="button" class="boton-borde" onClick={() => window.print()}>
            {t('detalle.imprimir')}
          </button>
          {sePuedeCancelar(p) &&
            (cancelar ? (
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
                class="boton-borde boton-borde--peligro"
                onClick={() => setCancelar(true)}
              >
                {t('accion.cancelar')}
              </button>
            ))}
        </div>
      </div>

      {error && (
        <p class="aviso-error" role="alert">
          {error}
        </p>
      )}

      <div class="detalle-admin__grilla">
        <div class="detalle-admin__columna">
          <section class="caja caja--cliente">
            <div>
              <h2>{p.cliente.nombre}</h2>
              <p>
                <a href={`tel:${p.cliente.telefono}`}>{p.cliente.telefono}</a>
              </p>
              <p>
                <strong>
                  {t(domicilio ? 'carrito.domicilio' : 'carrito.retiro')}
                  {p.entrega.distanciaKm !== null && ` · ${p.entrega.distanciaKm} km`}
                </strong>
              </p>
              {p.entrega.referencia && <p class="ficha__descripcion">{p.entrega.referencia}</p>}
              <p class="ficha__descripcion">
                {formatear(t('detalle.recibido'), { hora: hora(p.creadoEn, idioma) })}
              </p>
            </div>
            {domicilio && ubicacion && (
              <div class="caja__mapa">
                <div ref={contenedorMapa} class="caja__mapa-lienzo" aria-hidden="true" />
                {ruta && (
                  <a href={ruta.maps} target="_blank" rel="noopener" class="caja__mapa-enlace">
                    {t('detalle.abrirMaps')}
                  </a>
                )}
              </div>
            )}
          </section>

          <section class="caja caja--sin-relleno">
            <table class="tabla-pedidos tabla-pedidos--siempre">
              <thead>
                <tr>
                  <th scope="col">{t('detalle.col.producto')}</th>
                  <th scope="col">{t('detalle.col.presentacion')}</th>
                  <th scope="col">{t('detalle.col.cant')}</th>
                  <th scope="col">{t('detalle.col.subtotal')}</th>
                </tr>
              </thead>
              <tbody>
                {p.lineas.map((l) => (
                  <tr key={l.codigoBarras}>
                    <td>
                      <strong>{textoEn(l.nombre, idioma)}</strong>
                    </td>
                    <td>{textoEn(l.presentacion, idioma)}</td>
                    <td>{l.cantidad}</td>
                    <td>{c(l.precioUnitario * l.cantidad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div class="caja__totales">
              <span>
                {t('carrito.subtotal')} {c(p.subtotal)} · {t('carrito.envio')}{' '}
                {p.envio === 0 ? t('carrito.envio.gratis') : c(p.envio)}
              </span>
              <strong>
                {t('checkout.total')} {c(p.total)}
              </strong>
            </div>
          </section>

          <section class="caja">
            <h2>{t('detalle.notas')}</h2>
            {notas.length === 0 ? (
              <p class="ficha__descripcion">{t('detalle.nota.vacia')}</p>
            ) : (
              <ul class="notas" role="list">
                {notas.map((n) => (
                  <li key={n.id}>
                    <small>{hora(n.en, idioma)}</small> {n.texto}
                  </li>
                ))}
              </ul>
            )}
            <form class="mapa-ubicacion__buscar" onSubmit={agregarNota}>
              <input
                value={nota}
                maxLength={500}
                placeholder={t('detalle.nota.placeholder')}
                aria-label={t('detalle.notas')}
                onInput={(e) => setNota(e.currentTarget.value)}
              />
              <button type="submit" class="boton-borde" disabled={ocupado || !nota.trim()}>
                {t('detalle.nota.agregar')}
              </button>
            </form>
          </section>
        </div>

        <div class="detalle-admin__columna">
          <section class="caja">
            <h2>
              {t('pedido.pago')} · {t(`pago.${p.pago.metodo}` as ClaveUI)}
            </h2>
            {p.pago.comprobante ? (
              <>
                <button
                  type="button"
                  class="comprobante-miniatura"
                  onClick={() => comprobante.current?.showModal()}
                >
                  <img src={p.pago.comprobante} alt={t('detalle.ampliar')} />
                  <span>{t('detalle.ampliar')}</span>
                </button>
                <dialog
                  ref={comprobante}
                  class="dialogo-comprobante"
                  onClick={() => comprobante.current?.close()}
                >
                  <img src={p.pago.comprobante} alt={t('admin.verComprobante')} />
                </dialog>
              </>
            ) : (
              <p class="ficha__descripcion">{t('detalle.pagoAlRecibir')}</p>
            )}
            {revisarSinpe && (
              <>
                <p class="ficha__descripcion">{t('detalle.verificar')}</p>
                <div class="detalle-admin__pago">
                  <button
                    type="button"
                    class="boton-principal-grande"
                    disabled={ocupado}
                    onClick={() => hacer('confirmar')}
                  >
                    {t('detalle.confirmarPago')}
                  </button>
                  {p.pago.estado === 'por_revisar' && (
                    <button
                      type="button"
                      class="boton-borde boton-borde--peligro"
                      disabled={ocupado}
                      onClick={() => hacer('rechazarPago')}
                    >
                      {t('detalle.rechazar')}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>

          {domicilio && (
            <section class="caja">
              <h2>{t('detalle.asignarMoto')}</h2>
              {modoDemo ? (
                <>
                  <ul class="motos" role="list">
                    {[1, 2, 3].map((n) => (
                      <li key={n}>
                        <label class="casilla">
                          <input
                            type="radio"
                            name="moto"
                            checked={n === 1}
                            disabled={n !== 1}
                            readOnly
                          />
                          {n === 1
                            ? t('detalle.motoDemo')
                            : formatear(t('detalle.motoFicticia'), { n })}
                        </label>
                      </li>
                    ))}
                  </ul>
                  <small class="ficha__descripcion">{t('detalle.motoNota')}</small>
                </>
              ) : (
                <p>{p.repartidorUid ?? t('admin.sinMoto')}</p>
              )}
            </section>
          )}

          <section class="caja">
            <h2>{t('detalle.acciones')}</h2>
            {p.entregaParcial && <p class="aviso-envio">{t('pedido.parcialSinAlcohol')}</p>}
            {p.estado === 'en_camino' && p.llevaAlcohol && (
              <label class="casilla casilla--grande">
                <input
                  type="checkbox"
                  checked={cedula}
                  onChange={(e) => setCedula(e.currentTarget.checked)}
                />
                {t('repartidor.cedula')}
              </label>
            )}
            <div class="detalle-admin__pago">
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
                  {ocupado ? t('accion.enviando') : t(a.clave)}
                </button>
              ))}
            </div>
          </section>

          <section class="caja">
            <h2>{t('detalle.historial')}</h2>
            <ol class="historial" role="list">
              {p.historial.map((h, i) => (
                <li key={i}>
                  <small>{hora(h.en, idioma)}</small> · {t(`estado.${h.estado}` as ClaveUI)}
                  {h.nota && ` — ${h.nota}`}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
