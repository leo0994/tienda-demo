/**
 * App del repartidor (wireframe Repartidor): entregas asignadas, monto a
 * cobrar, ruta en Waze o Google Maps y cambios de estado.
 * Pensada para el celular: botones grandes y una entrega por tarjeta.
 */
import { useEffect, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { textoEn, usarTraducciones } from '@/i18n/utils';
import { mensajeDeError } from '@/lib/errores';
import { auth } from '@/lib/firebase';
import { formatoColones } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { cambiarEstado, enlacesRuta, escucharPedidos } from '@/lib/pedidosEnVivo';
import { entrarDemo } from '@/lib/sesion';

const ACTIVOS = ['confirmado', 'preparando', 'en_camino'];
const MOTIVOS = ['noEstaba', 'direccion', 'cedula', 'rechazo'] as const;

export default function AppRepartidor({ idioma, modoDemo }: { idioma: Idioma; modoDemo: boolean }) {
  const t = usarTraducciones(idioma);
  const [uid, setUid] = useState<string | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let dejar = () => {};
    void (modoDemo ? entrarDemo() : Promise.resolve(auth.currentUser))
      .then((usuario) => {
        if (!usuario) throw new Error('sin_sesion');
        setUid(usuario.uid);
        dejar = escucharPedidos('repartidor', usuario.uid, modoDemo, setPedidos, () =>
          setError(t('admin.errorCarga')),
        );
      })
      .catch(() => setError(t('admin.errorCarga')));
    return () => dejar();
  }, [modoDemo]);

  if (error) return <p class="aviso-error">{error}</p>;
  if (!pedidos || !uid) return <p class="aviso-vacio">{t('admin.cargando')}</p>;

  const mios = pedidos.filter((p) => p.entrega.modo === 'domicilio' && p.repartidorUid === uid);
  const activos = mios.filter((p) => ACTIVOS.includes(p.estado));
  const inicioDelDia = new Date();
  inicioDelDia.setHours(0, 0, 0, 0);
  const entregadas = mios.filter(
    (p) => p.estado === 'entregado' && p.creadoEn.toMillis() >= inicioDelDia.getTime(),
  );

  return (
    <div class="repartidor">
      {activos.length === 0 ? (
        <div class="aviso-vacio">
          <p>{t('repartidor.vacio')}</p>
          {modoDemo && <p>{t('repartidor.vacio.demo')}</p>}
        </div>
      ) : (
        <ul class="lista-pedidos" role="list">
          {activos.map((p) => (
            <li key={p.id}>
              <Entrega pedido={p} idioma={idioma} />
            </li>
          ))}
        </ul>
      )}
      {entregadas.length > 0 && (
        <section class="repartidor__historial">
          <h2>
            {t('repartidor.historial')} ({entregadas.length})
          </h2>
          <ul role="list">
            {entregadas.map((p) => (
              <li key={p.id}>
                #{p.numero} · {p.cliente.nombre} · {formatoColones(p.total, idioma)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Entrega({ pedido: p, idioma }: { pedido: Pedido; idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [cedula, setCedula] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [mostrarMotivo, setMostrarMotivo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const ruta = p.entrega.ubicacion
    ? enlacesRuta(p.entrega.ubicacion.lat, p.entrega.ubicacion.lng)
    : null;
  const pagado = p.pago.metodo === 'sinpe' && p.pago.estado === 'confirmado';

  async function hacer(accion: string, extra = {}) {
    setOcupado(true);
    setError('');
    try {
      await cambiarEstado(p.id, accion, extra);
    } catch (e) {
      setError(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <article class="entrega">
      <header class="entrega__cabecera">
        <span class="pedido-admin__numero">#{p.numero}</span>
        <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
      </header>

      <div class="entrega__cobro">
        <span>
          {pagado
            ? t('repartidor.yaPagado')
            : `${t('repartidor.cobrar')} · ${t('repartidor.conDatafono')}`}
        </span>
        <strong>{pagado ? '₡0' : c(p.total)}</strong>
      </div>

      <div class="entrega__cliente">
        <p>
          <strong>{p.cliente.nombre}</strong>
          {p.entrega.distanciaKm !== null && ` · ${p.entrega.distanciaKm} km`}
        </p>
        {p.entrega.referencia && <p class="ficha__descripcion">{p.entrega.referencia}</p>}
        <a class="boton-borde" href={`tel:${p.cliente.telefono}`}>
          {t('repartidor.llamar')} · {p.cliente.telefono}
        </a>
      </div>

      {ruta && (
        <div class="entrega__rutas">
          <a class="boton-borde" href={ruta.waze} target="_blank" rel="noopener">
            {t('repartidor.waze')}
          </a>
          <a class="boton-borde" href={ruta.maps} target="_blank" rel="noopener">
            {t('repartidor.maps')}
          </a>
        </div>
      )}

      <details class="entrega__productos">
        <summary>
          {t('pedido.detalle')} ({p.lineas.reduce((n, l) => n + l.cantidad, 0)})
        </summary>
        <ul role="list">
          {p.lineas.map((l) => (
            <li key={l.codigoBarras}>
              {l.cantidad} × {textoEn(l.nombre, idioma)} · {textoEn(l.presentacion, idioma)}
            </li>
          ))}
        </ul>
      </details>

      {p.llevaAlcohol && <p class="aviso-envio">{t('repartidor.conAlcohol')}</p>}
      {error && (
        <p class="aviso-error" role="alert">
          {error}
        </p>
      )}

      {p.estado !== 'en_camino' ? (
        <button
          type="button"
          class="boton-principal-grande"
          disabled={ocupado}
          onClick={() => hacer('salir')}
        >
          {ocupado ? t('accion.enviando') : t('accion.salir')}
        </button>
      ) : (
        <div class="entrega__acciones">
          {p.llevaAlcohol && (
            <label class="casilla casilla--grande">
              <input
                type="checkbox"
                checked={cedula}
                onChange={(e) => setCedula(e.currentTarget.checked)}
              />
              {t('repartidor.cedula')}
            </label>
          )}
          <button
            type="button"
            class="boton-principal-grande"
            disabled={ocupado || (p.llevaAlcohol && !cedula)}
            onClick={() => hacer('entregar', { cedulaVerificada: cedula })}
          >
            {ocupado ? t('accion.enviando') : t('accion.entregar')}
          </button>
          {mostrarMotivo ? (
            <div class="entrega__motivo">
              <label class="campo">
                {t('repartidor.motivo')}
                <select value={motivo} onChange={(e) => setMotivo(e.currentTarget.value)}>
                  <option value="" />
                  {MOTIVOS.map((m) => (
                    <option key={m} value={m}>
                      {t(`motivo.${m}` as ClaveUI)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                class="boton-peligro"
                disabled={ocupado || !motivo}
                onClick={() => hacer('noEntregado', { motivo })}
              >
                {t('accion.noEntregado')}
              </button>
            </div>
          ) : (
            <button type="button" class="enlace-boton" onClick={() => setMostrarMotivo(true)}>
              {t('accion.noEntregado')}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
