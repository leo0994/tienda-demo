/**
 * Secciones (wireframe AdminSecciones): orden, nombre y descripción en
 * los dos idiomas, visible, en el inicio y mayoría de edad. En la demo,
 * los cambios van a la burbuja y se ven en el menú de la tienda.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { formatear, textoEn, usarTraducciones } from '@/i18n/utils';
import {
  ajustesSecciones,
  escucharBurbuja,
  guardarSeccion,
  restaurarSeccion,
} from '@/lib/ajustesEnVivo';
import type { Seccion } from '@/lib/modelo';
import { entrarDemo } from '@/lib/sesion';

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  secciones: Seccion[];
  cuentas: Record<string, number>;
}

export default function AdminSecciones({ idioma, modoDemo, secciones, cuentas }: Props) {
  const t = usarTraducciones(idioma);
  const cambios = ajustesSecciones.value;
  const [elegida, setElegida] = useState(secciones[0]?.id ?? '');
  const [listo, setListo] = useState(!modoDemo);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (!modoDemo) return;
    void entrarDemo()
      .then(() => escucharBurbuja())
      .catch(() => undefined)
      .finally(() => setListo(true));
  }, [modoDemo]);

  const vistas = secciones.map((s) => cambios.get(s.id) ?? s).sort((a, b) => a.orden - b.orden);
  const actual = vistas.find((s) => s.id === elegida);

  async function guardar(lista: Seccion[]) {
    setOcupado(true);
    setAviso('');
    try {
      await Promise.all(lista.map((s) => guardarSeccion(s, modoDemo)));
      setAviso(t('admin.guardado'));
    } catch {
      setAviso(t('error.general'));
    } finally {
      setOcupado(false);
    }
  }

  // Mover intercambia el orden con la vecina y guarda las dos
  function mover(id: string, paso: -1 | 1) {
    const i = vistas.findIndex((s) => s.id === id);
    const otra = vistas[i + paso];
    const esta = vistas[i];
    if (!otra || !esta) return;
    void guardar([
      { ...esta, orden: otra.orden },
      { ...otra, orden: esta.orden },
    ]);
  }

  return (
    <div class="admin-secciones">
      <div>
        <p class="ficha__descripcion">{t('secciones.ayuda')}</p>
        {modoDemo && <p class="aviso-envio">{t('secciones.demo')}</p>}
        <ol class="lista-secciones" role="list">
          {vistas.map((s, i) => (
            <li key={s.id} class={`fila-seccion${elegida === s.id ? ' fila-seccion--activa' : ''}`}>
              <div class="fila-seccion__orden">
                <button
                  type="button"
                  disabled={i === 0 || ocupado || !listo}
                  aria-label={`${t('secciones.subir')}: ${textoEn(s.nombre, idioma)}`}
                  onClick={() => mover(s.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={i === vistas.length - 1 || ocupado || !listo}
                  aria-label={`${t('secciones.bajar')}: ${textoEn(s.nombre, idioma)}`}
                  onClick={() => mover(s.id, 1)}
                >
                  ↓
                </button>
              </div>
              <button type="button" class="fila-seccion__datos" onClick={() => setElegida(s.id)}>
                <strong>{textoEn(s.nombre, idioma)}</strong>
                <small>
                  {formatear(t('secciones.productos'), { n: cuentas[s.id] ?? 0 })} ·{' '}
                  {formatear(t('secciones.enInicio'), {
                    v: t(s.enInicio ? 'secciones.si' : 'secciones.no'),
                  })}
                </small>
              </button>
              <span class="pedido-admin__chips">
                {cambios.has(s.id) && (
                  <span class="chip chip--pendiente">{t('productos.editado')}</span>
                )}
                {!s.visible && <span class="chip chip--cancelado">{t('secciones.oculta')}</span>}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {actual && (
        <FormSeccion
          key={actual.id + (cambios.has(actual.id) ? 'e' : '')}
          seccion={actual}
          base={secciones.find((s) => s.id === actual.id)!}
          editada={cambios.has(actual.id)}
          idioma={idioma}
          modoDemo={modoDemo}
          deshabilitado={!listo || ocupado}
          alGuardar={(s) => guardar([s])}
          alRestaurar={async () => {
            setOcupado(true);
            await restaurarSeccion(actual.id).catch(() => undefined);
            setOcupado(false);
          }}
        />
      )}
      {aviso && (
        <p class="aviso-envio aviso-envio--listo admin-secciones__aviso" role="status">
          {aviso}
        </p>
      )}
    </div>
  );
}

function FormSeccion(props: {
  seccion: Seccion;
  base: Seccion;
  editada: boolean;
  idioma: Idioma;
  modoDemo: boolean;
  deshabilitado: boolean;
  alGuardar: (s: Seccion) => void;
  alRestaurar: () => void;
}) {
  const t = usarTraducciones(props.idioma);
  const [s, setS] = useState(props.seccion);
  const texto = (campo: 'nombre' | 'descripcion', idioma: 'es' | 'en', valor: string) =>
    setS({ ...s, [campo]: { es: s[campo]?.es ?? '', en: s[campo]?.en ?? '', [idioma]: valor } });

  return (
    <form
      class="caja form-seccion"
      onSubmit={(e) => {
        e.preventDefault();
        if (!s.nombre.es.trim()) return;
        props.alGuardar(s);
      }}
    >
      <h2>{t('secciones.editar')}</h2>
      {(['es', 'en'] as const).map((i) => (
        <div key={i} class="campos">
          <label class="campo">
            {t('secciones.nombre')} ({i.toUpperCase()})
            <input
              value={s.nombre[i] ?? ''}
              maxLength={40}
              required={i === 'es'}
              onInput={(e) => texto('nombre', i, e.currentTarget.value)}
            />
          </label>
          <label class="campo">
            {t('secciones.descripcion')} ({i.toUpperCase()})
            <input
              value={s.descripcion?.[i] ?? ''}
              maxLength={80}
              onInput={(e) => texto('descripcion', i, e.currentTarget.value)}
            />
          </label>
        </div>
      ))}
      <label class="casilla">
        <input
          type="checkbox"
          checked={s.visible}
          onChange={(e) => setS({ ...s, visible: e.currentTarget.checked })}
        />
        {t('secciones.visible')}
      </label>
      <label class="casilla">
        <input
          type="checkbox"
          checked={s.enInicio}
          onChange={(e) => setS({ ...s, enInicio: e.currentTarget.checked })}
        />
        {t('secciones.inicio')}
      </label>
      <label class="casilla">
        <input
          type="checkbox"
          checked={Boolean(s.requiereEdad)}
          onChange={(e) => setS({ ...s, requiereEdad: e.currentTarget.checked })}
        />
        {t('secciones.edad')}
      </label>
      <div class="pedido-admin__acciones">
        <button type="submit" class="boton-principal-grande" disabled={props.deshabilitado}>
          {t('admin.guardar')}
        </button>
        {props.modoDemo && props.editada && (
          <button
            type="button"
            class="boton-borde"
            disabled={props.deshabilitado}
            onClick={props.alRestaurar}
          >
            {t('secciones.restaurar')}
          </button>
        )}
      </div>
    </form>
  );
}
