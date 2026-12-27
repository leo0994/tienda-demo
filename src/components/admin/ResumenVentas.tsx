/** Resumen de ventas (wireframe AdminResumen), calculado con src/lib/resumen.ts. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { formatoColones } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { escucharPedidos } from '@/lib/pedidosEnVivo';
import {
  aCsv,
  calcularResumen,
  inicioDePeriodo,
  type Periodo,
  type PedidoResumen,
} from '@/lib/resumen';
import { SinAcceso, sesionDelEquipo } from '@/lib/sesion';
import AccesoDenegado from './AccesoDenegado';

const PERIODOS: Periodo[] = ['hoy', 'semana', 'mes'];

function aResumen(p: Pedido): PedidoResumen {
  return { ...p, creadoEnMs: p.creadoEn.toMillis() };
}

export default function ResumenVentas({ idioma, modoDemo }: { idioma: Idioma; modoDemo: boolean }) {
  const t = usarTraducciones(idioma);
  const c = (n: number) => formatoColones(n, idioma);
  const [pedidos, setPedidos] = useState<PedidoResumen[] | null>(null);
  const [sinAcceso, setSinAcceso] = useState<SinAcceso | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('hoy');
  const [error, setError] = useState('');

  useEffect(() => {
    let dejar = () => {};
    void sesionDelEquipo(modoDemo, ['admin'])
      .then((usuario) => {
        dejar = escucharPedidos(
          'admin',
          usuario.uid,
          modoDemo,
          (lista) => setPedidos(lista.map(aResumen)),
          () => setError(t('admin.errorCarga')),
        );
      })
      .catch((e) => (e instanceof SinAcceso ? setSinAcceso(e) : setError(t('admin.errorCarga'))));
    return () => dejar();
  }, [modoDemo]);

  const desde = inicioDePeriodo(periodo);
  const r = useMemo(() => (pedidos ? calcularResumen(pedidos, desde) : null), [pedidos, periodo]);

  function exportar() {
    if (!pedidos) return;
    const enPeriodo = pedidos.filter((p) => p.creadoEnMs >= desde.getTime());
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(
      new Blob([aCsv(enPeriodo)], { type: 'text/csv;charset=utf-8' }),
    );
    enlace.download = `ventas-${periodo}-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  if (sinAcceso) return <AccesoDenegado idioma={idioma} correo={sinAcceso.correo} />;
  if (error) return <p class="aviso-error">{error}</p>;
  if (!r || !pedidos) return <p class="aviso-vacio">{t('admin.cargando')}</p>;

  const maximo = Math.max(1, ...r.porHora);
  const domicilio = Math.round((r.domicilioPct / 100) * r.pedidos);

  return (
    <div class="resumen-ventas">
      <div class="panel__titulo">
        <h1>{t('resumen.titulo')}</h1>
        <div class="resumen-ventas__acciones">
          <div class="filtros-chips" role="tablist">
            {PERIODOS.map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={periodo === p}
                class={`chip-filtro${periodo === p ? ' chip-filtro--activo' : ''}`}
                onClick={() => setPeriodo(p)}
              >
                {t(`periodo.${p}`)}
              </button>
            ))}
          </div>
          <button type="button" class="boton-borde" onClick={exportar}>
            {t('resumen.exportar')}
          </button>
        </div>
      </div>
      {modoDemo && <p class="ficha__descripcion">{t('resumen.demo')}</p>}

      <dl class="panel__cifras panel__cifras--grandes">
        <div>
          <dt>{t('resumen.ventas')}</dt>
          <dd>{c(r.ventas)}</dd>
        </div>
        <div>
          <dt>{t('resumen.pedidos')}</dt>
          <dd>{r.pedidos}</dd>
          <small>
            {formatear(t('resumen.pedidos.desc'), { d: domicilio, r: r.pedidos - domicilio })}
          </small>
        </div>
        <div>
          <dt>{t('resumen.ticket')}</dt>
          <dd>{c(r.ticketPromedio)}</dd>
          <small>{t('resumen.ticket.desc')}</small>
        </div>
        <div>
          <dt>{t('resumen.clientes')}</dt>
          <dd>{r.clientesNuevos}</dd>
          <small>{t('resumen.clientes.desc')}</small>
        </div>
      </dl>

      <div class="resumen-ventas__grilla">
        <section class="caja">
          <h2>{t('resumen.porHora')}</h2>
          <div class="barras" role="img" aria-label={t('resumen.grafico')}>
            {r.porHora.map((n, h) => (
              <div key={h} class="barras__columna" title={`${h}:00 · ${n}`}>
                <span class="barras__barra" style={{ height: `${(n / maximo) * 100}%` }} />
              </div>
            ))}
          </div>
          <div class="barras__eje" aria-hidden="true">
            <span>12 a. m.</span>
            <span>6 a. m.</span>
            <span>12 p. m.</span>
            <span>6 p. m.</span>
            <span>11 p. m.</span>
          </div>
        </section>

        <div class="detalle-admin__columna">
          <section class="caja">
            <h2>{t('resumen.masVendidos')}</h2>
            {r.masVendidos.length === 0 ? (
              <p class="ficha__descripcion">{t('resumen.sinDatos')}</p>
            ) : (
              <ol class="mas-vendidos">
                {r.masVendidos.map((m) => (
                  <li key={textoEn(m.nombre, idioma)}>
                    <span>{textoEn(m.nombre, idioma)}</span>
                    <strong>{formatear(t('resumen.unidades'), { n: m.unidades })}</strong>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section class="caja resumen-ventas__reparto">
            <div>
              <h2>{t('resumen.entrega')}</h2>
              <p>{formatear(t('resumen.domicilio'), { n: r.domicilioPct })}</p>
              <p>{formatear(t('resumen.retiro'), { n: r.pedidos ? 100 - r.domicilioPct : 0 })}</p>
            </div>
            <div>
              <h2>{t('resumen.pago')}</h2>
              <p>{formatear(t('resumen.sinpe'), { n: r.sinpePct })}</p>
              <p>{formatear(t('resumen.otros'), { n: r.pedidos ? 100 - r.sinpePct : 0 })}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
