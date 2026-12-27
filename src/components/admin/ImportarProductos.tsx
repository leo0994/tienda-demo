/**
 * Importar y exportar productos en CSV (wireframe AdminProductos).
 * La lógica está en src/lib/importar.ts; aquí solo la vista previa y
 * el guardado al confirmar.
 */
import { useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import { aplicarAjustes } from '@/lib/ajustes';
import { ajustes, guardarProducto } from '@/lib/ajustesEnVivo';
import {
  aFilas,
  exportarCatalogo,
  exportarErrores,
  leerCsv,
  previsualizar,
  type Vista,
} from '@/lib/importar';
import type { Producto, Seccion } from '@/lib/modelo';

function descargar(texto: string, nombre: string) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  productos: Producto[];
  secciones: Seccion[];
}

export default function ImportarProductos({ idioma, modoDemo, productos, secciones }: Props) {
  const t = usarTraducciones(idioma);
  const [vista, setVista] = useState<(Vista & { archivo: string }) | null>(null);
  const [estado, setEstado] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const catalogo = aplicarAjustes(productos, ajustes.value);

  async function leer(archivo: File) {
    setEstado('');
    const texto = await archivo.text();
    const v = previsualizar(
      aFilas(leerCsv(texto)),
      catalogo,
      secciones.map((s) => s.id),
    );
    setVista({ ...v, archivo: archivo.name });
  }

  async function confirmar() {
    if (!vista) return;
    setOcupado(true);
    const aGuardar = modoDemo ? vista.actualizados : [...vista.actualizados, ...vista.nuevos];
    try {
      for (const p of aGuardar) await guardarProducto(p, modoDemo);
      setEstado(formatear(t('importar.listo'), { n: aGuardar.length }));
      setVista(null);
    } catch {
      setEstado(t('error.general'));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section class="caja importar">
      <div class="importar__acciones">
        <button
          type="button"
          class="boton-borde"
          onClick={() => descargar(exportarCatalogo(catalogo), 'productos.csv')}
        >
          {t('importar.exportar')}
        </button>
        <label class="boton-principal-grande importar__archivo">
          {t('importar.importar')}
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const archivo = e.currentTarget.files?.[0];
              if (archivo) void leer(archivo);
              e.currentTarget.value = '';
            }}
          />
        </label>
      </div>
      <small class="ficha__descripcion">{t('importar.ayuda')}</small>
      {estado && (
        <p class="aviso-envio aviso-envio--listo" role="status">
          {estado}
        </p>
      )}

      {vista && (
        <div class="importar__vista">
          <h2>{formatear(t('importar.vista'), { archivo: vista.archivo })}</h2>
          <p>
            <strong>{formatear(t('importar.nuevos'), { n: vista.nuevos.length })}</strong> ·{' '}
            <strong>
              {formatear(t('importar.actualizados'), { n: vista.actualizados.length })}
            </strong>{' '}
            ·{' '}
            <strong class={vista.errores.length ? 'texto-error' : ''}>
              {formatear(t('importar.errores'), { n: vista.errores.length })}
            </strong>
          </p>
          <p class="ficha__descripcion">{t('importar.nada')}</p>
          {modoDemo && vista.nuevos.length > 0 && (
            <p class="aviso-envio">{t('importar.demoNuevos')}</p>
          )}
          {vista.nuevos.length + vista.actualizados.length === 0 && vista.errores.length === 0 && (
            <p>{t('importar.sinCambios')}</p>
          )}
          <ul class="importar__lista" role="list">
            {vista.actualizados.slice(0, 8).map((p) => (
              <li key={p.id}>↻ {textoEn(p.nombre, idioma)}</li>
            ))}
            {vista.nuevos.slice(0, 8).map((p) => (
              <li key={p.id}>+ {textoEn(p.nombre, idioma)}</li>
            ))}
            {vista.errores.slice(0, 8).map((e) => (
              <li key={e.numero} class="texto-error">
                {formatear(t('importar.fila'), { n: e.numero })}: {e.fila.nombre || e.fila.codigo} —{' '}
                {e.errores.map((x) => t(`importar.error.${x}` as ClaveUI)).join(', ')}
              </li>
            ))}
          </ul>
          <div class="pedido-admin__acciones">
            <button
              type="button"
              class="boton-principal-grande"
              disabled={
                ocupado || vista.actualizados.length + (modoDemo ? 0 : vista.nuevos.length) === 0
              }
              onClick={confirmar}
            >
              {t('importar.confirmar')}
            </button>
            {vista.errores.length > 0 && (
              <button
                type="button"
                class="boton-borde"
                onClick={() => descargar(exportarErrores(vista.errores), 'filas-con-error.csv')}
              >
                {t('importar.descargarErrores')}
              </button>
            )}
            <button type="button" class="enlace-boton" onClick={() => setVista(null)}>
              {t('importar.cancelar')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
