/**
 * Checkout (wireframes Checkout y PagoSinpe): datos, entrega y pago.
 * El envío que se muestra lo cotiza el servidor; el pedido lo crea la
 * Function crearPedido, que vuelve a calcular todo (CLAUDE.md, regla 1).
 */
import { httpsCallable } from 'firebase/functions';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { lineas, modoEntrega, vaciar } from '@/lib/carrito';
import { mensajeDeError } from '@/lib/errores';
import { functions } from '@/lib/firebase';
import type { Coordenadas } from '@/lib/mapas';
import { ajustes, productoVisible } from '@/lib/ajustesEnVivo';
import { formatoColones, precioFinal, type ConfigTienda, type Producto } from '@/lib/modelo';
import { entrarDemo } from '@/lib/sesion';
import MapaUbicacion from './MapaUbicacion';

type Metodo = 'sinpe' | 'datafono' | 'tienda';
const COMPROBANTE_EJEMPLO = '/demo/comprobante-sinpe.svg';
const CLAVE_DATOS = 'datosCliente';

interface Props {
  idioma: Idioma;
  productos: Producto[];
  config: Pick<ConfigTienda, 'entregas' | 'ubicacion' | 'sinpe' | 'modoDemo'>;
}

export default function CheckoutVista({ idioma, productos, config }: Props) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  if (config.entregas.pausadas && modoEntrega.value === 'domicilio') modoEntrega.value = 'retiro';
  const domicilio = modoEntrega.value === 'domicilio';

  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [ubicacion, setUbicacion] = useState<Coordenadas | null>(null);
  const [referencia, setReferencia] = useState('');
  const [metodo, setMetodo] = useState<Metodo>('sinpe');
  const [comprobante, setComprobante] = useState<string | null>(null);
  const [cotizacion, setCotizacion] = useState<{ envio: number; distanciaKm: number } | null>(null);
  const [errorEnvio, setErrorEnvio] = useState('');
  const [cotizando, setCotizando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Datos guardados de la última compra
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE_DATOS) ?? '{}');
      setNombre(d.nombre ?? '');
      setTelefono(d.telefono ?? '');
    } catch {
      // sin datos guardados
    }
    if (config.modoDemo) void entrarDemo().catch(() => undefined);
  }, [config.modoDemo]);

  // Métodos válidos según la entrega
  useEffect(() => {
    if (domicilio && metodo === 'tienda') setMetodo('datafono');
    if (!domicilio && metodo === 'datafono') setMetodo('tienda');
  }, [domicilio, metodo]);

  const cambios = ajustes.value;
  const porCodigo = useMemo(
    () =>
      new Map(
        productos
          .map(productoVisible)
          .flatMap((p) => p.presentaciones.map((x) => [x.codigoBarras, { p, x }] as const)),
      ),
    [productos, cambios],
  );
  const filas = lineas.value.flatMap((l) => {
    const e = porCodigo.get(l.codigoBarras);
    return e ? [{ ...e, cantidad: l.cantidad }] : [];
  });
  const subtotal = filas.reduce((s, f) => s + precioFinal(f.x) * f.cantidad, 0);
  const envio = domicilio ? (cotizacion?.envio ?? null) : 0;

  function alMoverPin(punto: Coordenadas) {
    setUbicacion(punto);
    setErrorEnvio('');
    clearTimeout(espera.current);
    // Esperar a que el usuario deje de mover el pin antes de cotizar
    espera.current = setTimeout(async () => {
      setCotizando(true);
      try {
        const r = await httpsCallable<unknown, { envio: number; distanciaKm: number }>(
          functions,
          'cotizarEnvio',
        )({ ...punto, subtotal });
        setCotizacion(r.data);
      } catch (e) {
        setCotizacion(null);
        setErrorEnvio(mensajeDeError(e, idioma));
      } finally {
        setCotizando(false);
      }
    }, 600);
  }

  async function pedir(evento: Event) {
    evento.preventDefault();
    setError('');
    setEnviando(true);
    try {
      if (config.modoDemo) await entrarDemo();
      localStorage.setItem(CLAVE_DATOS, JSON.stringify({ nombre, telefono }));
      const r = await httpsCallable<unknown, { id: string }>(
        functions,
        'crearPedido',
      )({
        lineas: lineas.value,
        entrega: {
          modo: modoEntrega.value,
          ubicacion: domicilio ? ubicacion : undefined,
          referencia,
        },
        cliente: { nombre, telefono },
        pago: { metodo, comprobante: metodo === 'sinpe' ? comprobante : undefined },
        idioma,
      });
      vaciar();
      location.href = `/${idioma}/tienda/pedido/?id=${r.data.id}`;
    } catch (e) {
      setError(mensajeDeError(e, idioma));
      setEnviando(false);
    }
  }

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

  const metodos: Metodo[] = domicilio ? ['sinpe', 'datafono'] : ['sinpe', 'tienda'];
  const listo =
    nombre.trim().length >= 2 &&
    telefono.replace(/\D/g, '').length >= 8 &&
    (!domicilio || (ubicacion && cotizacion)) &&
    (metodo !== 'sinpe' || comprobante);

  return (
    <form class="carrito checkout" onSubmit={pedir} noValidate>
      <div class="carrito__principal">
        <fieldset class="paso">
          <legend>
            <span class="paso__numero">1</span>
            {t('checkout.paso.datos')}
          </legend>
          <div class="campos">
            <label class="campo">
              {t('checkout.nombre')}
              <input
                required
                autoComplete="name"
                value={nombre}
                onInput={(e) => setNombre(e.currentTarget.value)}
              />
            </label>
            <label class="campo">
              {t('checkout.telefono')}
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="8888-8888"
                value={telefono}
                onInput={(e) => setTelefono(e.currentTarget.value)}
              />
              <small>{t('checkout.telefono.ayuda')}</small>
            </label>
          </div>
        </fieldset>

        <fieldset class="paso">
          <legend>
            <span class="paso__numero">2</span>
            {t('checkout.paso.entrega')}
          </legend>
          <div class="pestanas" role="radiogroup" aria-label={t('checkout.paso.entrega')}>
            {(['domicilio', 'retiro'] as const).map((modo) => (
              <button
                key={modo}
                type="button"
                role="radio"
                aria-checked={modoEntrega.value === modo}
                class={`pestana${modoEntrega.value === modo ? ' pestana--activa' : ''}`}
                disabled={modo === 'domicilio' && config.entregas.pausadas}
                onClick={() => (modoEntrega.value = modo)}
              >
                {t(modo === 'domicilio' ? 'carrito.domicilio' : 'carrito.retiro')}
                {modo === 'domicilio' && config.entregas.pausadas && (
                  <small> · {t('pausadas.noDisponible')}</small>
                )}
              </button>
            ))}
          </div>
          {domicilio ? (
            <>
              <MapaUbicacion
                idioma={idioma}
                centro={config.ubicacion}
                valor={ubicacion}
                alCambiar={alMoverPin}
              />
              {errorEnvio && (
                <div class="aviso-error" role="alert">
                  <p>{errorEnvio}</p>
                  {/* Fuera de cobertura (wireframe Estados): ofrecer salidas */}
                  <button
                    type="button"
                    class="enlace-boton"
                    onClick={() => (modoEntrega.value = 'retiro')}
                  >
                    {t('checkout.cobertura.retiro')}
                  </button>
                </div>
              )}
              <label class="campo">
                {t('checkout.referencia')}
                <textarea
                  rows={2}
                  maxLength={200}
                  placeholder={t('checkout.referencia.ejemplo')}
                  value={referencia}
                  onInput={(e) => setReferencia(e.currentTarget.value)}
                />
              </label>
            </>
          ) : (
            <p class="aviso-envio">{t('checkout.retiro.texto')}</p>
          )}
        </fieldset>

        <fieldset class="paso">
          <legend>
            <span class="paso__numero">3</span>
            {t('checkout.paso.pago')}
          </legend>
          <div class="opciones-pago">
            {metodos.map((m) => (
              <label key={m} class={`opcion-pago${metodo === m ? ' opcion-pago--activa' : ''}`}>
                <input
                  type="radio"
                  name="pago"
                  value={m}
                  checked={metodo === m}
                  onChange={() => setMetodo(m)}
                />
                <strong>{t(`pago.${m}` as ClaveUI)}</strong>
                <span>{t(`pago.${m}.desc` as ClaveUI)}</span>
              </label>
            ))}
          </div>
          {metodo === 'sinpe' && (
            <div class="sinpe">
              <p>
                {formatear(t('pago.sinpe.numero'), {
                  numero: config.sinpe.numero,
                  titular: config.sinpe.titular,
                })}
              </p>
              {comprobante ? (
                <div class="sinpe__adjunto">
                  <img src={comprobante} alt="" width={60} height={93} />
                  <span>✓ {t('pago.sinpe.adjuntado')}</span>
                </div>
              ) : (
                <button
                  type="button"
                  class="boton-borde"
                  onClick={() => setComprobante(COMPROBANTE_EJEMPLO)}
                >
                  {t('pago.sinpe.ejemplo')}
                </button>
              )}
              {config.modoDemo && <small>{t('pago.sinpe.demo')}</small>}
            </div>
          )}
        </fieldset>
      </div>

      <aside class="resumen" aria-label={t('checkout.resumen')}>
        <h2 class="resumen__titulo">{t('checkout.resumen')}</h2>
        <ul class="resumen__lineas" role="list">
          {filas.map(({ p, x, cantidad }) => (
            <li key={x.codigoBarras}>
              <span>
                {cantidad} × {textoEn(p.nombre, idioma)}
                <small> · {textoEn(x.nombre, idioma)}</small>
              </span>
              <span>{c(precioFinal(x) * cantidad)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div>
            <dt>{t('carrito.subtotal')}</dt>
            <dd>{c(subtotal)}</dd>
          </div>
          <div class="resumen__secundario">
            <dt>{t('carrito.envio')}</dt>
            <dd>
              {!domicilio
                ? t('carrito.envio.retiro')
                : cotizando
                  ? t('checkout.envio.calculando')
                  : cotizacion
                    ? cotizacion.envio === 0
                      ? t('carrito.envio.gratis')
                      : `${c(cotizacion.envio)} · ${cotizacion.distanciaKm} km`
                    : t('checkout.envio.marca')}
            </dd>
          </div>
          <div class="resumen__total">
            <dt>{t('checkout.total')}</dt>
            <dd>{c(subtotal + (envio ?? 0))}</dd>
          </div>
        </dl>
        {error && (
          <p class="aviso-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" class="boton-principal-grande" disabled={!listo || enviando}>
          {enviando ? t('checkout.enviando') : t('checkout.pedir')}
        </button>
        <small class="resumen__nota">{t('checkout.aviso')}</small>
      </aside>
    </form>
  );
}
