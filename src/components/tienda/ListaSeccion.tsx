/**
 * Productos de una sección con filtros y orden (wireframe Catálogo).
 * Todo se filtra en el navegador: la sección ya viene completa en la página.
 */
import { useMemo, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { formatoColones, rangoDePrecio, type Producto, type Seccion } from '@/lib/modelo';
import GrillaProductos from './GrillaProductos';

type Orden = 'recientes' | 'precioAsc' | 'precioDesc' | 'nombre';
const POR_PAGINA = 12;

export default function ListaSeccion({
  productos,
  idioma,
  secciones,
}: {
  productos: Producto[];
  idioma: Idioma;
  /** En "Todos los productos": chips para ir a una sección. */
  secciones?: Seccion[];
}) {
  const t = usarTraducciones(idioma);
  const techo = useMemo(
    () => Math.max(...productos.map((p) => rangoDePrecio(p).min), 0),
    [productos],
  );
  const [precioMax, setPrecioMax] = useState(techo);
  const [conStock, setConStock] = useState(false);
  const [enOferta, setEnOferta] = useState(false);
  const [orden, setOrden] = useState<Orden>('recientes');
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [seccion, setSeccion] = useState('');

  const filtrados = useMemo(() => {
    const lista = productos.filter((p) => {
      if (seccion && !p.seccionIds.includes(seccion)) return false;
      if (rangoDePrecio(p).min > precioMax) return false;
      if (conStock && !p.presentaciones.some((x) => x.disponible)) return false;
      if (enOferta && !p.presentaciones.some((x) => x.precioOferta !== null)) return false;
      return true;
    });
    const comparar: Record<Orden, (a: Producto, b: Producto) => number> = {
      recientes: (a, b) => b.creadoEn.localeCompare(a.creadoEn),
      precioAsc: (a, b) => rangoDePrecio(a).min - rangoDePrecio(b).min,
      precioDesc: (a, b) => rangoDePrecio(b).min - rangoDePrecio(a).min,
      nombre: (a, b) => textoEn(a.nombre, idioma).localeCompare(textoEn(b.nombre, idioma), idioma),
    };
    return lista.sort(comparar[orden]);
  }, [productos, precioMax, conStock, enOferta, orden, idioma, seccion]);

  function limpiar() {
    setPrecioMax(techo);
    setConStock(false);
    setEnOferta(false);
  }

  return (
    <div class="catalogo">
      <aside class="filtros" aria-labelledby="filtros-titulo">
        <h2 id="filtros-titulo" class="filtros__titulo">
          {t('seccion.filtros')}
        </h2>
        <label class="filtros__grupo">
          <span class="filtros__etiqueta">
            {t('seccion.precio')}: <strong>{formatoColones(precioMax, idioma)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={techo}
            step={100}
            value={precioMax}
            onInput={(e) => {
              setPrecioMax(Number(e.currentTarget.value));
              setVisibles(POR_PAGINA);
            }}
          />
        </label>
        <fieldset class="filtros__grupo">
          <legend class="filtros__etiqueta">{t('seccion.disponibilidad')}</legend>
          <label class="casilla">
            <input
              type="checkbox"
              checked={conStock}
              onChange={(e) => setConStock(e.currentTarget.checked)}
            />
            {t('seccion.conStock')}
          </label>
          <label class="casilla">
            <input
              type="checkbox"
              checked={enOferta}
              onChange={(e) => setEnOferta(e.currentTarget.checked)}
            />
            {t('seccion.enOferta')}
          </label>
        </fieldset>
        {(conStock || enOferta || precioMax < techo) && (
          <button type="button" class="enlace-boton" onClick={limpiar}>
            {t('seccion.limpiar')}
          </button>
        )}
      </aside>

      <div class="catalogo__resultados">
        {secciones && (
          <div class="filtros-chips catalogo__ir">
            <span>{t('catalogo.irA')}</span>
            {[
              { id: '', nombre: { es: t('catalogo.todas'), en: t('catalogo.todas') } },
              ...secciones,
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={seccion === s.id}
                class={`chip-filtro${seccion === s.id ? ' chip-filtro--activo' : ''}`}
                onClick={() => {
                  setSeccion(s.id);
                  setVisibles(POR_PAGINA);
                }}
              >
                {textoEn(s.nombre, idioma)}
              </button>
            ))}
          </div>
        )}
        <div class="catalogo__barra">
          <p aria-live="polite">{formatear(t('seccion.productos'), { n: filtrados.length })}</p>
          <label class="catalogo__orden">
            {t('seccion.ordenar')}
            <select value={orden} onChange={(e) => setOrden(e.currentTarget.value as Orden)}>
              <option value="recientes">{t('orden.recientes')}</option>
              <option value="precioAsc">{t('orden.precioAsc')}</option>
              <option value="precioDesc">{t('orden.precioDesc')}</option>
              <option value="nombre">{t('orden.nombre')}</option>
            </select>
          </label>
        </div>
        {filtrados.length === 0 ? (
          <p class="aviso-vacio">{t('seccion.vacio')}</p>
        ) : (
          <GrillaProductos productos={filtrados.slice(0, visibles)} idioma={idioma} />
        )}
        {visibles < filtrados.length && (
          <div class="catalogo__mas">
            <button
              type="button"
              class="boton-borde"
              onClick={() => setVisibles((n) => n + POR_PAGINA)}
            >
              {t('seccion.cargarMas')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
