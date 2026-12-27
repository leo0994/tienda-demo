/**
 * Formulario completo de producto (wireframe AdminProductoForm).
 * En la demo guarda en la burbuja del visitante; en una tienda real, en
 * `productos`. Las fotos llegan con Cloudinary (PENDIENTE).
 */
import { useEffect, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { codigoInterno, validarProductoCompleto } from '@/lib/ajustes';
import {
  ajustes,
  escucharBurbuja,
  guardarProducto,
  productoVisible,
  restaurarProducto,
} from '@/lib/ajustesEnVivo';
import type { Presentacion, Producto, Seccion } from '@/lib/modelo';
import { entrarDemo } from '@/lib/sesion';
import ImagenProducto from '@/components/tienda/ImagenProducto';
import { rutaProducto } from '@/components/tienda/TarjetaProducto';

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  productos: Producto[];
  secciones: Seccion[];
  minimo: number;
}

export default function AdminProductoForm({
  idioma,
  modoDemo,
  productos,
  secciones,
  minimo,
}: Props) {
  const t = usarTraducciones(idioma);
  const [id, setId] = useState<string | null>(null);
  const [listo, setListo] = useState(!modoDemo);

  useEffect(() => {
    setId(new URLSearchParams(location.search).get('id'));
    if (!modoDemo) return;
    void entrarDemo()
      .then(() => escucharBurbuja())
      .catch(() => undefined)
      .finally(() => setListo(true));
  }, [modoDemo]);

  const base = productos.find((p) => p.id === id);
  if (id === null) return null;
  if (!base) return <p class="aviso-vacio">{t('productoForm.noEncontrado')}</p>;
  // Se espera a la burbuja para empezar con los cambios ya guardados
  if (!listo) return <p class="aviso-vacio">{t('admin.cargando')}</p>;
  return (
    <Formulario
      key={base.id + (ajustes.value.has(base.id) ? '-e' : '')}
      base={base}
      inicial={productoVisible(base)}
      editado={ajustes.value.has(base.id)}
      idioma={idioma}
      modoDemo={modoDemo}
      secciones={secciones}
      minimo={minimo}
    />
  );
}

function Formulario(props: {
  base: Producto;
  inicial: Producto;
  editado: boolean;
  idioma: Idioma;
  modoDemo: boolean;
  secciones: Seccion[];
  minimo: number;
}) {
  const { base, idioma, modoDemo, secciones } = props;
  const t = usarTraducciones(idioma);
  const [p, setP] = useState<Producto>(props.inicial);
  const [estado, setEstado] = useState<'' | 'guardando' | 'guardado'>('');
  const [error, setError] = useState('');
  const [agregando, setAgregando] = useState(false);

  const texto = (campo: 'nombre' | 'descripcion', i: 'es' | 'en', valor: string) =>
    setP({ ...p, [campo]: { ...p[campo], [i]: valor } });
  const cambiarPres = (codigo: string, campos: Partial<Presentacion>) =>
    setP({
      ...p,
      presentaciones: p.presentaciones.map((x) =>
        x.codigoBarras === codigo ? { ...x, ...campos } : x,
      ),
    });

  async function guardar(ev: Event) {
    ev.preventDefault();
    setError('');
    const r = validarProductoCompleto(
      base,
      p,
      secciones.map((s) => s.id),
    );
    if (!r.ok) {
      setError(t(`error.${r.error}` as ClaveUI));
      return;
    }
    setEstado('guardando');
    try {
      await guardarProducto(r.producto, modoDemo);
      setEstado('guardado');
    } catch {
      setError(t('error.general'));
      setEstado('');
    }
  }

  const sinElegir = secciones.filter((s) => !p.seccionIds.includes(s.id));

  return (
    <form class="detalle-admin" onSubmit={guardar}>
      <div class="detalle-admin__cabecera">
        <div>
          <p class="migas">
            <a href={`/${idioma}/admin/productos/`}>{t('admin.menu.productos')}</a> /{' '}
            {t('productoForm.editarTodo')}
          </p>
          <h1>{textoEn(p.nombre, idioma) || '—'}</h1>
        </div>
        <div class="detalle-admin__botones">
          <a class="boton-borde" href={rutaProducto(idioma, base.id)} target="_blank">
            {t('productoForm.vistaPrevia')}
          </a>
          <button type="submit" class="boton-principal-grande" disabled={estado === 'guardando'}>
            {estado === 'guardando' ? t('productos.guardando') : t('productos.guardar')}
          </button>
        </div>
      </div>
      {modoDemo && <p class="aviso-envio">{t('productoForm.demoNota')}</p>}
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

      <div class="detalle-admin__grilla">
        <div class="detalle-admin__columna">
          <section class="caja">
            <h2>{t('productoForm.fotos')}</h2>
            <div class="fotos-producto">
              <div class="fotos-producto__principal">
                <ImagenProducto producto={base} alt="" />
                <span class="insignia-producto">{t('productoForm.principal')}</span>
              </div>
              <button
                type="button"
                class="fotos-producto__subir"
                disabled
                title={t('productoForm.subirPendiente')}
              >
                {t('productoForm.subir')}
              </button>
            </div>
            <small class="ficha__descripcion">{t('productoForm.subirPendiente')}</small>
            <div class="campos campos--dos">
              <label class="campo">
                {t('productoForm.nombre')} (ES)
                <input
                  required
                  maxLength={80}
                  value={p.nombre.es}
                  onInput={(e) => texto('nombre', 'es', e.currentTarget.value)}
                />
              </label>
              <label class="campo">
                {t('productoForm.nombre')} (EN)
                <input
                  maxLength={80}
                  value={p.nombre.en ?? ''}
                  onInput={(e) => texto('nombre', 'en', e.currentTarget.value)}
                />
              </label>
            </div>
            <label class="campo">
              {t('productoForm.marca')}
              <input
                maxLength={40}
                value={p.marca}
                onInput={(e) => setP({ ...p, marca: e.currentTarget.value })}
              />
            </label>
            {(['es', 'en'] as const).map((i) => (
              <label key={i} class="campo">
                {t('productoForm.descripcion')} ({i.toUpperCase()})
                <textarea
                  rows={2}
                  maxLength={300}
                  value={p.descripcion[i] ?? ''}
                  onInput={(e) => texto('descripcion', i, e.currentTarget.value)}
                />
              </label>
            ))}
            <div class="campo">
              {t('productoForm.secciones')}
              <div class="chips-secciones">
                {p.seccionIds.map((sid) => {
                  const s = secciones.find((x) => x.id === sid);
                  return (
                    <button
                      key={sid}
                      type="button"
                      class="chip-seccion"
                      aria-label={`${t('productoForm.quitar')}: ${s ? textoEn(s.nombre, idioma) : sid}`}
                      onClick={() =>
                        setP({ ...p, seccionIds: p.seccionIds.filter((x) => x !== sid) })
                      }
                    >
                      {s ? textoEn(s.nombre, idioma) : sid} ×
                    </button>
                  );
                })}
                {sinElegir.length > 0 && (
                  <select
                    class="chip-seccion chip-seccion--agregar"
                    value=""
                    aria-label={t('productoForm.agregarSeccion')}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      if (v) setP({ ...p, seccionIds: [...p.seccionIds, v] });
                    }}
                  >
                    <option value="">{t('productoForm.agregarSeccion')}</option>
                    {sinElegir.map((s) => (
                      <option key={s.id} value={s.id}>
                        {textoEn(s.nombre, idioma)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </section>

          <section class="caja caja--sin-relleno">
            <div class="caja__cabecera">
              <div>
                <h2>{t('productoForm.presentaciones')}</h2>
                <small class="ficha__descripcion">{t('productoForm.presentaciones.ayuda')}</small>
              </div>
              <button
                type="button"
                class="enlace-boton"
                disabled={agregando}
                onClick={() => {
                  setAgregando(true);
                  setP({
                    ...p,
                    presentaciones: [
                      ...p.presentaciones,
                      {
                        codigoBarras: codigoInterno(),
                        nombre: { es: t('productoForm.nuevaPres'), en: '' },
                        precio: 1000,
                        precioOferta: null,
                        disponible: true,
                      },
                    ],
                  });
                  setAgregando(false);
                }}
              >
                {t('productoForm.agregarPres')}
              </button>
            </div>
            <table class="tabla-presentaciones tabla-presentaciones--form">
              <thead>
                <tr>
                  <th scope="col">{t('producto.presentacion')}</th>
                  <th scope="col">{t('productoForm.codigo')}</th>
                  <th scope="col">{t('productos.precio')}</th>
                  <th scope="col">{t('productos.oferta')}</th>
                  <th scope="col">{t('productos.disponible')}</th>
                  <th scope="col">
                    <span class="solo-lectores">{t('productoForm.quitar')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {p.presentaciones.map((x) => (
                  <tr key={x.codigoBarras}>
                    <td>
                      <input
                        class="input-texto"
                        value={x.nombre.es}
                        aria-label={`${t('producto.presentacion')} (ES)`}
                        onInput={(e) =>
                          cambiarPres(x.codigoBarras, {
                            nombre: { ...x.nombre, es: e.currentTarget.value },
                          })
                        }
                      />
                      <input
                        class="input-texto"
                        value={x.nombre.en ?? ''}
                        placeholder="EN"
                        aria-label={`${t('producto.presentacion')} (EN)`}
                        onInput={(e) =>
                          cambiarPres(x.codigoBarras, {
                            nombre: { ...x.nombre, en: e.currentTarget.value },
                          })
                        }
                      />
                    </td>
                    <td>
                      <code>{x.codigoBarras}</code>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        step={50}
                        value={x.precio}
                        aria-label={t('productos.precio')}
                        onInput={(e) =>
                          cambiarPres(x.codigoBarras, { precio: Number(e.currentTarget.value) })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        step={50}
                        value={x.precioOferta ?? ''}
                        aria-label={t('productos.oferta')}
                        onInput={(e) =>
                          cambiarPres(x.codigoBarras, {
                            precioOferta:
                              e.currentTarget.value === '' ? null : Number(e.currentTarget.value),
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={x.disponible}
                        aria-label={t('productos.disponible')}
                        onChange={(e) =>
                          cambiarPres(x.codigoBarras, { disponible: e.currentTarget.checked })
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        class="linea__quitar"
                        disabled={p.presentaciones.length === 1}
                        aria-label={`${t('productoForm.quitar')}: ${x.nombre.es}`}
                        onClick={() =>
                          setP({
                            ...p,
                            presentaciones: p.presentaciones.filter(
                              (y) => y.codigoBarras !== x.codigoBarras,
                            ),
                          })
                        }
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <div class="detalle-admin__columna">
          <section class="caja">
            <h2>{t('productoForm.publicacion')}</h2>
            <label class="casilla">
              <input
                type="checkbox"
                checked={p.activo}
                onChange={(e) => setP({ ...p, activo: e.currentTarget.checked })}
              />
              {t('productos.visible')}
            </label>
            <label class="casilla">
              <input
                type="checkbox"
                checked={p.destacado}
                onChange={(e) => setP({ ...p, destacado: e.currentTarget.checked })}
              />
              {t('productos.destacado')}
            </label>
            <label class="casilla">
              <input
                type="checkbox"
                checked={p.esAlcohol}
                onChange={(e) => setP({ ...p, esAlcohol: e.currentTarget.checked })}
              />
              {t('productoForm.alcohol')}
            </label>
          </section>
          <section class="caja">
            <h2>{t('productoForm.inventario')}</h2>
            {/* PENDIENTE: editar el mínimo por presentación desde aquí */}
            <p>{formatear(t('productoForm.avisar'), { n: props.minimo })}</p>
            <small class="ficha__descripcion">{t('productoForm.agotadoAuto')}</small>
          </section>
          <section class="caja">
            <h2>{t('productoForm.combina')}</h2>
            <small class="ficha__descripcion">{t('productoForm.combinaAyuda')}</small>
          </section>
          <div class="pedido-admin__acciones">
            {modoDemo && props.editado && (
              <button
                type="button"
                class="boton-borde"
                onClick={async () => {
                  await restaurarProducto(base.id).catch(() => undefined);
                  setP(base);
                }}
              >
                {t('productos.restaurar')}
              </button>
            )}
            <button
              type="button"
              class="enlace-boton enlace-boton--peligro"
              disabled={modoDemo}
              title={modoDemo ? t('productoForm.eliminarDemo') : ''}
            >
              {t('productoForm.eliminar')}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
