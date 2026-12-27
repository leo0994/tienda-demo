/**
 * Entregas y tarifas (wireframe AdminEntregas). En la demo la
 * configuración está bloqueada (ADR-0004): se ve todo, pero no se
 * guarda. En una tienda real, el admin guarda en config/tienda.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import { mapas, type MapaControlado } from '@/lib/mapas';
import { formatoColones, type ConfigTienda } from '@/lib/modelo';
import { redondear50 } from '../../../functions/src/negocio/pedido';

interface Props {
  idioma: Idioma;
  config: Pick<ConfigTienda, 'entregas' | 'ubicacion' | 'modoDemo'>;
}

const MOTOS_DEMO = [
  { n: 'Moto 1', estado: 'enEntrega' },
  { n: 'Moto 2', estado: 'disponible' },
  { n: 'Moto 3', estado: 'disponible' },
] as const;

export default function AdminEntregas({ idioma, config }: Props) {
  const t = usarTraducciones(idioma);
  const bloqueado = config.modoDemo;
  const [e, setE] = useState(config.entregas);
  const [estado, setEstado] = useState('');
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaControlado | null>(null);

  useEffect(() => {
    void mapas
      .mostrarMapa(contenedor.current!, {
        centro: config.ubicacion,
        soloLectura: true,
        radioKm: e.radioMaximoKm,
        zoom: 12,
      })
      .then((m) => (mapa.current = m));
    return () => mapa.current?.destruir();
  }, []);

  useEffect(() => mapa.current?.cambiarRadio?.(e.radioMaximoKm), [e.radioMaximoKm]);

  const numero = (campo: keyof typeof e) => (ev: Event) => {
    const valor = (ev.currentTarget as HTMLInputElement).value;
    setE({ ...e, [campo]: valor === '' && campo === 'envioGratisDesde' ? null : Number(valor) });
  };

  async function guardar(ev: Event) {
    ev.preventDefault();
    if (bloqueado) return;
    setEstado(t('admin.guardando'));
    try {
      const [{ doc, updateDoc }, { db }] = await Promise.all([
        import('firebase/firestore'),
        import('@/lib/firebase'),
      ]);
      await updateDoc(doc(db, 'config', 'tienda'), { entregas: e });
      setEstado(t('admin.guardado'));
    } catch {
      setEstado(t('error.general'));
    }
  }

  const ejemploKm = 2;
  const ejemplo = redondear50(e.tarifaBase + e.precioPorKm * ejemploKm);

  return (
    <form class="admin-entregas" onSubmit={guardar}>
      <div class="admin-entregas__mapa">
        <div
          ref={contenedor}
          class="caja__mapa-lienzo"
          aria-label={t('entregas.mapa')}
          role="img"
        />
        <p class="admin-entregas__leyenda">{t('entregas.mapa')}</p>
      </div>
      <div class="detalle-admin__columna">
        {bloqueado && <p class="aviso-envio">{t('admin.bloqueado')}</p>}
        <fieldset class="caja" disabled={bloqueado}>
          <h2>{t('entregas.tarifa')}</h2>
          <div class="campos campos--dos">
            <label class="campo">
              {t('entregas.base')}
              <input
                type="number"
                min={0}
                step={50}
                value={e.tarifaBase}
                onInput={numero('tarifaBase')}
              />
            </label>
            <label class="campo">
              {t('entregas.porKm')}
              <input
                type="number"
                min={0}
                step={50}
                value={e.precioPorKm}
                onInput={numero('precioPorKm')}
              />
            </label>
            <label class="campo">
              {t('entregas.radio')}
              <input
                type="number"
                min={1}
                max={30}
                step={0.5}
                value={e.radioMaximoKm}
                onInput={numero('radioMaximoKm')}
              />
            </label>
            <label class="campo">
              {t('entregas.minimo')}
              <input
                type="number"
                min={0}
                step={500}
                value={e.compraMinima}
                onInput={numero('compraMinima')}
              />
            </label>
          </div>
          <label class="campo">
            {t('entregas.gratis')}
            <input
              type="number"
              min={0}
              step={500}
              value={e.envioGratisDesde ?? ''}
              onInput={numero('envioGratisDesde')}
            />
            <small>{t('entregas.gratisAyuda')}</small>
          </label>
          <p class="ficha__descripcion">
            {formatear(t('entregas.ejemplo.texto'), {
              km: ejemploKm,
              monto: formatoColones(ejemplo, idioma),
            })}
          </p>
        </fieldset>
        <fieldset class="caja" disabled={bloqueado}>
          <h2>{t('entregas.horario')}</h2>
          {/* PENDIENTE: horarios por día; la demo y el comercio original abren 24/7 */}
          <label class="casilla">
            <input type="checkbox" checked disabled />
            {t('entregas.24h')}
          </label>
          <label class="casilla">
            <input type="checkbox" checked disabled />
            {t('entregas.retiro24h')}
          </label>
          <label class="casilla">
            <input
              type="checkbox"
              checked={e.pausadas}
              onChange={(ev) => setE({ ...e, pausadas: ev.currentTarget.checked })}
            />
            {t('entregas.pausar')}
          </label>
        </fieldset>
        <section class="caja">
          <h2>{t('entregas.repartidores')}</h2>
          {/* PENDIENTE: en una tienda real, la lista sale de usuarios con rol repartidor */}
          <ul class="motos" role="list">
            {MOTOS_DEMO.map((m) => (
              <li key={m.n} class="motos__fila">
                <span>{m.n}</span>
                <span
                  class={`chip ${m.estado === 'disponible' ? 'chip--entregado' : 'chip--en_camino'}`}
                >
                  {t(m.estado === 'disponible' ? 'entregas.disponible' : 'entregas.enEntrega')}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <button type="submit" class="boton-principal-grande" disabled={bloqueado}>
          {t('admin.guardar')}
        </button>
        {estado && <p role="status">{estado}</p>}
      </div>
    </form>
  );
}
