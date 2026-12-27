/** Resultados de búsqueda: lee ?q= de la URL y busca en nombre, marca y sección. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import type { Producto, Seccion } from '@/lib/modelo';
import { coincide } from '@/lib/texto';
import GrillaProductos from './GrillaProductos';

export default function Buscador({
  productos,
  secciones,
  idioma,
  whatsapp,
}: {
  productos: Producto[];
  secciones: Seccion[];
  idioma: Idioma;
  whatsapp?: string;
}) {
  const t = usarTraducciones(idioma);
  const [q, setQ] = useState('');

  useEffect(() => {
    setQ(new URLSearchParams(location.search).get('q') ?? '');
  }, []);

  const resultados = useMemo(() => {
    if (!q.trim()) return [];
    const nombreSeccion = new Map(secciones.map((s) => [s.id, s.nombre]));
    return productos.filter((p) => {
      const texto = [
        p.nombre.es,
        p.nombre.en ?? '',
        p.marca,
        ...p.seccionIds.map((id) => {
          const n = nombreSeccion.get(id);
          return n ? `${n.es} ${n.en ?? ''}` : '';
        }),
      ].join(' ');
      return coincide(texto, q);
    });
  }, [q, productos, secciones]);

  function alEscribir(valor: string) {
    setQ(valor);
    const url = new URL(location.href);
    url.searchParams.set('q', valor);
    history.replaceState(null, '', url);
  }

  return (
    <div>
      <label class="buscador-grande">
        <span class="solo-lectores">{t('buscar.titulo')}</span>
        <input
          type="search"
          value={q}
          placeholder={t('tienda.buscar')}
          onInput={(e) => alEscribir(e.currentTarget.value)}
          autoFocus
        />
      </label>
      {!q.trim() ? (
        <p class="aviso-vacio">{t('buscar.ayuda')}</p>
      ) : resultados.length === 0 ? (
        <div class="aviso-vacio">
          <p>{formatear(t('buscar.vacio'), { q })}</p>
          <p>{t('buscar.sugerencias')}</p>
          <div class="filtros-chips filtros-chips--centro">
            {secciones.map((s) => (
              <a key={s.id} class="chip-filtro" href={`/${idioma}/tienda/seccion/${s.id}/`}>
                {textoEn(s.nombre, idioma)}
              </a>
            ))}
          </div>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(q)}`}
              target="_blank"
              rel="noopener"
            >
              {t('buscar.whatsapp')}
            </a>
          )}
        </div>
      ) : (
        <>
          <p class="catalogo__barra" aria-live="polite">
            {formatear(t('buscar.resultados'), { n: resultados.length, q })}
          </p>
          <GrillaProductos productos={resultados} idioma={idioma} />
        </>
      )}
    </div>
  );
}
