/**
 * Administrar productos: precios, ofertas, disponible, destacado y
 * visible. En la demo los cambios van a la burbuja del visitante.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { validarEdicion } from '@/lib/ajustes';
import {
  ajustes,
  escucharBurbuja,
  guardarProducto,
  productoVisible,
  restaurarProducto,
} from '@/lib/ajustesEnVivo';
import type { Producto, Seccion } from '@/lib/modelo';
import { coincide } from '@/lib/texto';
import { entrarDemo } from '@/lib/sesion';
import ImagenProducto from '@/components/tienda/ImagenProducto';
import { rutaProducto } from '@/components/tienda/TarjetaProducto';
import ImportarProductos from './ImportarProductos';

const POR_PAGINA = 20;

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  productos: Producto[];
  secciones: Seccion[];
}

export default function AdminProductos({ idioma, modoDemo, productos, secciones }: Props) {
  const t = usarTraducciones(idioma);
  const [busqueda, setBusqueda] = useState('');
  const [seccion, setSeccion] = useState('');
  const [soloEditados, setSoloEditados] = useState(false);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [listo, setListo] = useState(!modoDemo);
  const cambios = ajustes.value;

  useEffect(() => {
    if (!modoDemo) return;
    void entrarDemo()
      .then(() => escucharBurbuja())
      .catch(() => undefined)
      .finally(() => setListo(true));
  }, [modoDemo]);

  const filtrados = useMemo(
    () =>
      productos.filter(
        (p) =>
          (!seccion || p.seccionIds.includes(seccion)) &&
          (!soloEditados || cambios.has(p.id)) &&
          (!busqueda.trim() ||
            coincide(`${p.nombre.es} ${p.nombre.en ?? ''} ${p.marca}`, busqueda)),
      ),
    [productos, seccion, soloEditados, busqueda, cambios],
  );

  return (
    <div class="admin-productos">
      {modoDemo && <p class="aviso-envio">{t('productos.demo')}</p>}
      {listo && (
        <ImportarProductos
          idioma={idioma}
          modoDemo={modoDemo}
          productos={productos}
          secciones={secciones}
        />
      )}
      <div class="admin-productos__filtros">
        <input
          type="search"
          value={busqueda}
          placeholder={t('productos.buscar')}
          aria-label={t('productos.buscar')}
          onInput={(e) => {
            setBusqueda(e.currentTarget.value);
            setVisibles(POR_PAGINA);
          }}
        />
        <select
          value={seccion}
          aria-label={t('tienda.secciones')}
          onChange={(e) => setSeccion(e.currentTarget.value)}
        >
          <option value="">{t('productos.todas')}</option>
          {secciones.map((s) => (
            <option key={s.id} value={s.id}>
              {textoEn(s.nombre, idioma)}
            </option>
          ))}
        </select>
        <label class="casilla">
          <input
            type="checkbox"
            checked={soloEditados}
            onChange={(e) => setSoloEditados(e.currentTarget.checked)}
          />
          {t('productos.soloEditados')} ({cambios.size})
        </label>
      </div>
      <p class="catalogo__barra">{formatear(t('productos.cuantos'), { n: filtrados.length })}</p>
      <ul class="lista-pedidos" role="list">
        {filtrados.slice(0, visibles).map((p) => (
          <li key={p.id}>
            <FilaProducto
              base={p}
              idioma={idioma}
              modoDemo={modoDemo}
              listo={listo}
              editado={cambios.has(p.id)}
            />
          </li>
        ))}
      </ul>
      {visibles < filtrados.length && (
        <div class="catalogo__mas">
          <button
            type="button"
            class="boton-borde"
            onClick={() => setVisibles((n) => n + POR_PAGINA)}
          >
            {t('productos.cargarMas')}
          </button>
        </div>
      )}
    </div>
  );
}

function FilaProducto({
  base,
  idioma,
  modoDemo,
  listo,
  editado,
}: {
  base: Producto;
  idioma: Idioma;
  modoDemo: boolean;
  listo: boolean;
  editado: boolean;
}) {
  const t = usarTraducciones(idioma);
  const actual = productoVisible(base);
  const [borrador, setBorrador] = useState<Producto>(actual);
  const [sucio, setSucio] = useState(false);
  const [estado, setEstado] = useState<'' | 'guardando' | 'guardado'>('');
  const [error, setError] = useState('');

  // Si cambia desde otra pestaña y no hay cambios sin guardar, refrescar
  useEffect(() => {
    if (!sucio) setBorrador(actual);
  }, [actual]);

  function cambiar(producto: Producto) {
    setBorrador(producto);
    setSucio(true);
    setEstado('');
    setError('');
  }

  function cambiarPres(codigo: string, campos: Partial<Producto['presentaciones'][number]>) {
    cambiar({
      ...borrador,
      presentaciones: borrador.presentaciones.map((p) =>
        p.codigoBarras === codigo ? { ...p, ...campos } : p,
      ),
    });
  }

  async function guardar() {
    const r = validarEdicion(base, borrador);
    if (!r.ok) {
      setError(t(`error.${r.error}` as ClaveUI));
      return;
    }
    setEstado('guardando');
    try {
      await guardarProducto(r.producto, modoDemo);
      setSucio(false);
      setEstado('guardado');
    } catch {
      setError(t('error.general'));
      setEstado('');
    }
  }

  async function restaurar() {
    setEstado('guardando');
    try {
      await restaurarProducto(base.id);
      setBorrador(base);
      setSucio(false);
      setEstado('');
    } catch {
      setError(t('error.general'));
      setEstado('');
    }
  }

  const nombre = textoEn(base.nombre, idioma);
  return (
    <article class={`fila-producto${borrador.activo ? '' : ' fila-producto--oculto'}`}>
      <div class="fila-producto__cabecera">
        <span class="fila-producto__imagen">
          <ImagenProducto producto={base} alt="" />
        </span>
        <div class="fila-producto__nombre">
          <strong>{nombre}</strong>
          <small>{base.marca}</small>
          <span class="pedido-admin__chips">
            {editado && <span class="chip chip--pendiente">{t('productos.editado')}</span>}
            {!borrador.activo && <span class="chip chip--cancelado">{t('productos.oculto')}</span>}
          </span>
        </div>
        <div class="fila-producto__interruptores">
          <label class="casilla">
            <input
              type="checkbox"
              checked={borrador.activo}
              onChange={(e) => cambiar({ ...borrador, activo: e.currentTarget.checked })}
            />
            {t('productos.visible')}
          </label>
          <label class="casilla">
            <input
              type="checkbox"
              checked={borrador.destacado}
              onChange={(e) => cambiar({ ...borrador, destacado: e.currentTarget.checked })}
            />
            {t('productos.destacado')}
          </label>
        </div>
      </div>

      <table class="tabla-presentaciones">
        <thead>
          <tr>
            <th scope="col">{t('producto.presentacion')}</th>
            <th scope="col">{t('productos.precio')} (₡)</th>
            <th scope="col">
              {t('productos.oferta')} (₡)
              <small> · {t('productos.ofertaAyuda')}</small>
            </th>
            <th scope="col">{t('productos.disponible')}</th>
          </tr>
        </thead>
        <tbody>
          {borrador.presentaciones.map((p) => (
            <tr key={p.codigoBarras}>
              <th scope="row">{textoEn(p.nombre, idioma)}</th>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={50}
                  value={p.precio}
                  aria-label={`${t('productos.precio')}: ${textoEn(p.nombre, idioma)}`}
                  onInput={(e) =>
                    cambiarPres(p.codigoBarras, { precio: Number(e.currentTarget.value) })
                  }
                />
              </td>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={50}
                  value={p.precioOferta ?? ''}
                  aria-label={`${t('productos.oferta')}: ${textoEn(p.nombre, idioma)}`}
                  onInput={(e) =>
                    cambiarPres(p.codigoBarras, {
                      precioOferta:
                        e.currentTarget.value === '' ? null : Number(e.currentTarget.value),
                    })
                  }
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={p.disponible}
                  aria-label={`${t('productos.disponible')}: ${textoEn(p.nombre, idioma)}`}
                  onChange={(e) =>
                    cambiarPres(p.codigoBarras, { disponible: e.currentTarget.checked })
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {error && (
        <p class="aviso-error" role="alert">
          {error}
        </p>
      )}
      {estado === 'guardado' && (
        <p class="aviso-envio aviso-envio--listo" role="status">
          {t('productos.guardado')}
        </p>
      )}

      <div class="pedido-admin__acciones">
        <button
          type="button"
          class="boton-principal-grande"
          disabled={!sucio || !listo || estado === 'guardando'}
          onClick={guardar}
        >
          {estado === 'guardando' ? t('productos.guardando') : t('productos.guardar')}
        </button>
        {modoDemo && editado && (
          <button
            type="button"
            class="boton-borde"
            disabled={estado === 'guardando'}
            onClick={restaurar}
          >
            {t('productos.restaurar')}
          </button>
        )}
        <a href={`/${idioma}/admin/producto/?id=${base.id}`} class="boton-borde">
          {t('productoForm.editarTodo')}
        </a>
        <a href={rutaProducto(idioma, base.id)} target="_blank" class="enlace-boton">
          {t('productos.verEnTienda')}
        </a>
      </div>
    </article>
  );
}
