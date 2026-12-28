/**
 * App del repartidor (wireframes Repartidor y RepartidorNoEntregado).
 *
 * - Arriba, la moto y si está disponible o en una entrega.
 * - La entrega actual, grande: mini mapa con el pin exacto, señas,
 *   cuánto cobrar y botones para Waze, Maps y llamar.
 * - Debajo, las siguientes entregas, compactas, con su botón "Salir".
 * - "No se pudo entregar" abre una hoja desde abajo con el motivo y,
 *   si el pedido trae licor y falta la cédula, la regla de la tienda.
 *
 * Pensada para el celular: botones grandes, una mano, poca lectura.
 */
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'preact/hooks';
import AccesoDenegado from '@/components/admin/AccesoDenegado';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { mensajeDeError } from '@/lib/errores';
import { db } from '@/lib/firebase';
import { mapas, type MapaControlado } from '@/lib/mapas';
import { formatoColones, type ConfigTienda } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { cambiarEstado, enlacesRuta, escucharPedidos } from '@/lib/pedidosEnVivo';
import { SinAcceso, sesionDelEquipo } from '@/lib/sesion';

type ReglaSinCedula = NonNullable<ConfigTienda['entregas']['sinCedula']>;

const ACTIVOS = ['confirmado', 'preparando', 'en_camino'];
const MOTIVOS = ['noEstaba', 'direccion', 'cedula', 'rechazo'] as const;

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  sinCedula: ReglaSinCedula;
}

export default function AppRepartidor({ idioma, modoDemo, sinCedula }: Props) {
  const t = usarTraducciones(idioma);
  const [uid, setUid] = useState<string | null>(null);
  const [moto, setMoto] = useState('');
  const [nombre, setNombre] = useState('');
  // Aviso que sube desde abajo al marcar una entrega
  const [aviso, setAviso] = useState<{ texto: string; id: number } | null>(null);
  function avisar(texto: string) {
    const id = Date.now();
    setAviso({ texto, id });
    setTimeout(() => setAviso((a) => (a?.id === id ? null : a)), 3200);
  }
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState('');
  const [sinAcceso, setSinAcceso] = useState<SinAcceso | null>(null);

  useEffect(() => {
    let dejar = () => {};
    void sesionDelEquipo(modoDemo, ['repartidor', 'admin'])
      .then((usuario) => {
        setUid(usuario.uid);
        dejar = escucharPedidos('repartidor', usuario.uid, modoDemo, setPedidos, () =>
          setError(t('admin.errorCarga')),
        );
        setNombre(modoDemo ? t('repartidor.nombreDemo') : (usuario.displayName ?? ''));
        if (modoDemo) setMoto(t('repartidor.motoDemo'));
        else
          void getDoc(doc(db, 'usuarios', usuario.uid))
            .then((d) => setMoto(String(d.data()?.moto ?? '')))
            .catch(() => {});
      })
      .catch((e) => (e instanceof SinAcceso ? setSinAcceso(e) : setError(t('admin.errorCarga'))));
    return () => dejar();
  }, [modoDemo]);

  if (sinAcceso) return <AccesoDenegado idioma={idioma} correo={sinAcceso.correo} />;
  if (error) return <p class="aviso-error">{error}</p>;
  if (!pedidos || !uid) return <p class="aviso-vacio">{t('admin.cargando')}</p>;

  const mios = pedidos.filter((p) => p.entrega.modo === 'domicilio' && p.repartidorUid === uid);
  const activos = mios.filter((p) => ACTIVOS.includes(p.estado));
  // La entrega actual es la que ya va en camino; si no hay, la próxima.
  const actual = activos.find((p) => p.estado === 'en_camino') ?? activos[0];
  const siguientes = activos.filter((p) => p !== actual);
  const inicioDelDia = new Date();
  inicioDelDia.setHours(0, 0, 0, 0);
  const entregadas = mios.filter(
    (p) => p.estado === 'entregado' && p.creadoEn.toMillis() >= inicioDelDia.getTime(),
  );
  const enEntrega = actual?.estado === 'en_camino';

  return (
    <div class="repartidor">
      <header class="repartidor__cabecera">
        <div>
          <h1>{t('repartidor.titulo')}</h1>
          {(nombre || moto) && (
            <p>{[nombre, moto && `${t('repartidor.moto')} ${moto}`].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <span class={`chip-moto ${enEntrega ? 'chip-moto--ocupado' : ''}`}>
          {enEntrega ? t('repartidor.ocupado') : t('repartidor.disponible')}
        </span>
      </header>

      {!actual ? (
        <div class="aviso-vacio">
          <p>{t('repartidor.vacio')}</p>
          {modoDemo && <p>{t('repartidor.vacio.demo')}</p>}
        </div>
      ) : (
        <Entrega
          key={actual.id}
          pedido={actual}
          idioma={idioma}
          sinCedula={sinCedula}
          avisar={avisar}
        />
      )}

      {siguientes.length > 0 && (
        <section class="repartidor__seccion">
          <h2>{t('repartidor.siguientes')}</h2>
          <ul class="siguientes" role="list">
            {siguientes.map((p) => (
              <li key={p.id}>
                <Siguiente pedido={p} idioma={idioma} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {aviso && (
        <p key={aviso.id} class="aviso-entregado" role="status">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.18" />
            <path
              d="M6.5 12.5l3.5 3.5 7.5-8"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          {aviso.texto}
        </p>
      )}

      {entregadas.length > 0 && (
        <section class="repartidor__seccion repartidor__historial">
          <h2>
            {t('repartidor.historial')} ({entregadas.length})
          </h2>
          <ul role="list">
            {entregadas.map((p) => (
              <li key={p.id}>
                #{p.numero} · {p.cliente.nombre} · {formatoColones(p.total, idioma)}
                {p.entregaParcial && ` · ${t('pedido.parcialSinAlcohol')}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Lo que el repartidor cobra, o que ya está pagado por SINPE. */
function textoCobro(p: Pedido, idioma: Idioma): string {
  const t = usarTraducciones(idioma);
  if (p.pago.metodo === 'sinpe' && p.pago.estado === 'confirmado') return t('repartidor.yaPagado');
  return `${t('repartidor.cobrar')}: ${formatoColones(p.total, idioma)} · ${t('repartidor.conDatafono')}`;
}

function usarAccion(pedidoId: string, idioma: Idioma) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  async function hacer(accion: string, extra = {}) {
    setOcupado(true);
    setError('');
    try {
      await cambiarEstado(pedidoId, accion, extra);
      return true;
    } catch (e) {
      setError(mensajeDeError(e, idioma));
      return false;
    } finally {
      setOcupado(false);
    }
  }
  return { ocupado, error, hacer };
}

function Entrega({
  pedido: p,
  idioma,
  sinCedula,
  avisar,
}: {
  pedido: Pedido;
  idioma: Idioma;
  sinCedula: ReglaSinCedula;
  avisar: (texto: string) => void;
}) {
  const t = usarTraducciones(idioma);
  const [cedula, setCedula] = useState(false);
  const [hoja, setHoja] = useState(false);
  const { ocupado, error, hacer } = usarAccion(p.id, idioma);
  const contenedorMapa = useRef<HTMLDivElement>(null);
  const ubicacion = p.entrega.ubicacion;
  const ruta = ubicacion ? enlacesRuta(ubicacion.lat, ubicacion.lng) : null;

  // Mini mapa de solo lectura con el pin exacto del cliente
  useEffect(() => {
    if (!ubicacion || !contenedorMapa.current) return;
    let mapa: MapaControlado | null = null;
    let vivo = true;
    void mapas
      .mostrarMapa(contenedorMapa.current, { centro: ubicacion, soloLectura: true, zoom: 16 })
      .then((m) => (vivo ? (mapa = m) : m.destruir()));
    return () => {
      vivo = false;
      mapa?.destruir();
    };
  }, [ubicacion?.lat, ubicacion?.lng]);

  return (
    <article class="entrega" aria-label={t('repartidor.actual')}>
      <header class="entrega__cabecera">
        <strong>
          #{p.numero} · {p.cliente.nombre}
        </strong>
        <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
      </header>

      {ubicacion && <div class="entrega__mapa" ref={contenedorMapa} />}

      <p class="entrega__dato">
        {t('repartidor.senas')}: {p.entrega.referencia || t('repartidor.sinSenas')}
        {p.entrega.distanciaKm !== null && ` · ${p.entrega.distanciaKm} km`}
      </p>
      <p class="entrega__dato entrega__dato--cobro">{textoCobro(p, idioma)}</p>

      <div class="entrega__rutas">
        {ruta && (
          <>
            <a class="boton-borde" href={ruta.waze} target="_blank" rel="noopener">
              {t('repartidor.waze.corto')}
            </a>
            <a class="boton-borde" href={ruta.maps} target="_blank" rel="noopener">
              {t('repartidor.maps.corto')}
            </a>
          </>
        )}
        <a class="boton-borde" href={`tel:${p.cliente.telefono}`}>
          {t('repartidor.llamar')}
        </a>
      </div>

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
            onClick={async () => {
              if (await hacer('entregar', { cedulaVerificada: cedula }))
                avisar(formatear(t('repartidor.aviso.entregado'), { numero: String(p.numero) }));
            }}
          >
            {ocupado ? t('accion.enviando') : t('accion.entregar')}
          </button>
          <button type="button" class="enlace-boton" onClick={() => setHoja(true)}>
            {t('accion.noEntregado')}
          </button>
        </div>
      )}

      {hoja && (
        <HojaNoEntregado
          pedido={p}
          idioma={idioma}
          sinCedula={sinCedula}
          avisar={avisar}
          alCerrar={() => setHoja(false)}
        />
      )}
    </article>
  );
}

function Siguiente({ pedido: p, idioma }: { pedido: Pedido; idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  const { ocupado, error, hacer } = usarAccion(p.id, idioma);
  return (
    <article class="siguiente">
      <div>
        <strong>
          #{p.numero} · {p.cliente.nombre}
        </strong>
        <p>
          {p.entrega.referencia || t('repartidor.sinSenas')}
          {p.entrega.distanciaKm !== null && ` · ${p.entrega.distanciaKm} km`}
        </p>
        <p>{textoCobro(p, idioma)}</p>
        {error && (
          <p class="aviso-error" role="alert">
            {error}
          </p>
        )}
      </div>
      {p.estado !== 'en_camino' && (
        <button type="button" class="boton-borde" disabled={ocupado} onClick={() => hacer('salir')}>
          {ocupado ? t('accion.enviando') : t('accion.salir')}
        </button>
      )}
    </article>
  );
}

/**
 * Hoja "No se pudo entregar". Si el pedido trae licor y el motivo es la
 * cédula, la regla sale de config/tienda.entregas.sinCedula: preguntar
 * (el repartidor elige), entregar sin alcohol o devolver todo.
 */
function HojaNoEntregado({
  pedido: p,
  idioma,
  sinCedula,
  avisar,
  alCerrar,
}: {
  pedido: Pedido;
  idioma: Idioma;
  sinCedula: ReglaSinCedula;
  avisar: (texto: string) => void;
  alCerrar: () => void;
}) {
  const t = usarTraducciones(idioma);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState('');
  const [licor, setLicor] = useState<'sinAlcohol' | 'devolver'>(
    sinCedula === 'devolver' ? 'devolver' : 'sinAlcohol',
  );
  const { ocupado, error, hacer } = usarAccion(p.id, idioma);
  const preguntaLicor = p.llevaAlcohol && motivo === 'cedula';

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  async function confirmar() {
    const accion = preguntaLicor && licor === 'sinAlcohol' ? 'entregarSinAlcohol' : 'noEntregado';
    if (await hacer(accion, { motivo })) {
      dialogo.current?.close();
      const clave =
        accion === 'entregarSinAlcohol' ? 'repartidor.aviso.entregado' : 'repartidor.aviso.tienda';
      avisar(formatear(t(clave), { numero: String(p.numero) }));
    }
  }

  return (
    <dialog
      ref={dialogo}
      class="hoja"
      aria-labelledby={`hoja-${p.id}`}
      onClose={alCerrar}
      onClick={(e) => e.target === dialogo.current && dialogo.current?.close()}
    >
      <div class="hoja__contenido">
        <span class="hoja__asa" aria-hidden="true" />
        <h2 id={`hoja-${p.id}`}>{t('accion.noEntregado')}</h2>
        <p class="hoja__texto">{t('repartidor.hoja.texto')}</p>

        <fieldset class="hoja__motivos">
          <legend class="solo-lectores">{t('repartidor.motivo')}</legend>
          {MOTIVOS.filter((m) => m !== 'cedula' || p.llevaAlcohol).map((m) => (
            <label key={m} class="opcion-radio">
              <input
                type="radio"
                name={`motivo-${p.id}`}
                value={m}
                checked={motivo === m}
                onChange={() => setMotivo(m)}
              />
              {t(`motivo.${m}` as ClaveUI)}
            </label>
          ))}
        </fieldset>

        {preguntaLicor && (
          <div class="hoja__licor">
            <strong>{t('repartidor.licor.pregunta')}</strong>
            {sinCedula === 'preguntar' ? (
              <>
                {(['sinAlcohol', 'devolver'] as const).map((o) => (
                  <label key={o} class="opcion-radio">
                    <input
                      type="radio"
                      name={`licor-${p.id}`}
                      checked={licor === o}
                      onChange={() => setLicor(o)}
                    />
                    {t(`repartidor.licor.${o}` as ClaveUI)}
                  </label>
                ))}
                <small>{t('repartidor.licor.regla')}</small>
              </>
            ) : (
              <p>
                {sinCedula === 'sinAlcohol'
                  ? t('repartidor.licor.fijaSinAlcohol')
                  : t('repartidor.licor.fijaDevolver')}
              </p>
            )}
          </div>
        )}

        {/* PENDIENTE: subir la foto a Cloudinary (subida firmada) y guardarla en el pedido. */}
        <button type="button" class="hoja__foto" disabled title={t('repartidor.foto.pronto')}>
          {t('repartidor.foto')}
          <small>{t('repartidor.foto.pronto')}</small>
        </button>

        {error && (
          <p class="aviso-error" role="alert">
            {error}
          </p>
        )}

        <div class="hoja__acciones">
          <button
            type="button"
            class="boton-principal-grande"
            disabled={ocupado || !motivo}
            onClick={confirmar}
          >
            {ocupado ? t('accion.enviando') : t('repartidor.confirmarAviso')}
          </button>
          <button type="button" class="enlace-boton" onClick={() => dialogo.current?.close()}>
            {t('repartidor.cerrar')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
