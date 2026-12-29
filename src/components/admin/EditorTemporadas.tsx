/**
 * Editor de textos de los temas (Panel → Temas): la barra de promos, el
 * título, el subtítulo y el botón del banner, en español e inglés, con
 * una vista previa en vivo con los colores y la letra del tema.
 *
 * En la demo los cambios van a la burbuja del visitante y la tienda los
 * muestra al instante (temporadasEnVivo.ts). En una tienda real van a
 * temporadas/{tema}.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  CAMPOS_EDITABLES,
  LARGO_MAXIMO,
  validarTextosTemporada,
  type CampoEditable,
  type TextosTemporada,
} from '@/datos/temporadas';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import {
  ajustesTemporadas,
  escucharBurbuja,
  guardarTemporada,
  restaurarTemporada,
} from '@/lib/ajustesEnVivo';
import { entrarDemo } from '@/lib/sesion';
import { archivosBanner } from '@/lib/temas';
import type { Paleta } from '@/temas/tipos';

export interface TemaEditable {
  id: string;
  nombre: string;
  original: TextosTemporada;
  paleta: Paleta;
  fuente: string;
}

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  temas: TemaEditable[];
  inicial: string;
}

export default function EditorTemporadas({ idioma, modoDemo, temas, inicial }: Props) {
  const t = usarTraducciones(idioma);
  const editados = ajustesTemporadas.value;
  const [elegido, setElegido] = useState(inicial);
  const tema = temas.find((x) => x.id === elegido) ?? temas[0]!;
  const [textos, setTextos] = useState<TextosTemporada>(editados.get(tema.id) ?? tema.original);
  const [verEn, setVerEn] = useState<'es' | 'en'>(idioma === 'en' ? 'en' : 'es');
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

  // Al cambiar de tema (o al llegar la burbuja), cargar sus textos
  useEffect(() => {
    setTextos(editados.get(tema.id) ?? tema.original);
    setAviso('');
  }, [tema.id, editados]);

  const errores = useMemo(() => validarTextosTemporada(textos), [textos]);
  const hayErrores = Object.keys(errores).length > 0;
  const editado = editados.has(tema.id);

  function cambiar(campo: CampoEditable, lengua: 'es' | 'en', valor: string) {
    setTextos((x) => ({ ...x, [campo]: { ...x[campo], [lengua]: valor } }));
  }

  async function guardar() {
    setOcupado(true);
    setAviso('');
    try {
      await guardarTemporada(tema.id, textos, modoDemo);
      setAviso(t('admin.guardado'));
    } catch {
      setAviso(t('error.general'));
    } finally {
      setOcupado(false);
    }
  }

  async function restaurar() {
    setOcupado(true);
    try {
      await restaurarTemporada(tema.id);
      setTextos(tema.original);
      setAviso(t('temasAdmin.restaurado'));
    } catch {
      setAviso(t('error.general'));
    } finally {
      setOcupado(false);
    }
  }

  function verEnTienda() {
    localStorage.setItem('temaDemo', tema.id);
    window.open(`/${idioma}/tienda/`, '_blank', 'noopener');
  }

  const p = tema.paleta;
  const vista = textos;

  return (
    <section class="caja editor-temas" aria-labelledby="editor-temas-titulo">
      <h2 id="editor-temas-titulo">{t('temasAdmin.textos')}</h2>
      {modoDemo && <p class="aviso-envio">{t('temasAdmin.demoTextos')}</p>}

      <div class="editor-temas__chips" role="tablist" aria-label={t('temasAdmin.textos')}>
        {temas.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={x.id === tema.id}
            class={`chip-filtro${x.id === tema.id ? ' chip-filtro--activo' : ''}`}
            onClick={() => setElegido(x.id)}
          >
            {x.nombre}
            {editados.has(x.id) && (
              <span class="editor-temas__punto" aria-label={t('temasAdmin.editado')} />
            )}
          </button>
        ))}
      </div>

      <div class="editor-temas__cuerpo">
        <fieldset class="editor-temas__campos" disabled={!listo || ocupado}>
          <legend class="solo-lectores">{tema.nombre}</legend>
          {CAMPOS_EDITABLES.map((campo) => (
            <div key={campo} class="editor-temas__campo">
              <span class="editor-temas__etiqueta">
                {t(`temasAdmin.campo.${campo}` as ClaveUI)}
              </span>
              {(['es', 'en'] as const).map((lengua) => {
                const valor = textos[campo][lengua];
                const error = errores[`${campo}.${lengua}`];
                const id = `campo-${tema.id}-${campo}-${lengua}`;
                const Control = campo === 'subtitulo' ? 'textarea' : 'input';
                return (
                  <label key={lengua} class="campo" for={id}>
                    <span class="editor-temas__lengua">
                      {lengua.toUpperCase()}
                      <small
                        class={
                          valor.length > LARGO_MAXIMO[campo] ? 'contador contador--mal' : 'contador'
                        }
                      >
                        {valor.length}/{LARGO_MAXIMO[campo]}
                      </small>
                    </span>
                    <Control
                      id={id}
                      value={valor}
                      rows={2}
                      aria-invalid={error ? 'true' : undefined}
                      aria-describedby={error ? `${id}-error` : undefined}
                      onInput={(e) =>
                        cambiar(campo, lengua, (e.currentTarget as HTMLInputElement).value)
                      }
                    />
                    {error && (
                      <small id={`${id}-error`} class="campo__error">
                        {error === 'vacio'
                          ? t('temasAdmin.error.vacio')
                          : formatear(t('temasAdmin.error.largo'), { n: LARGO_MAXIMO[campo] })}
                      </small>
                    )}
                  </label>
                );
              })}
            </div>
          ))}
        </fieldset>

        <div class="editor-temas__vista">
          <div class="editor-temas__vista-cabecera">
            <strong>{t('temasAdmin.asiSeVe')}</strong>
            <div class="selector-idioma-vista" role="group">
              {(['es', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  class={`chip-filtro${verEn === l ? ' chip-filtro--activo' : ''}`}
                  aria-pressed={verEn === l}
                  onClick={() => setVerEn(l)}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          {/* Mini banner con la paleta oscura y la letra del tema */}
          <div
            class="mini-banner"
            style={{
              '--mb-fondo': `linear-gradient(90deg, ${p.fondo} 20%, ${p.fondo}99 50%, ${p.fondo}00 80%), url(${archivosBanner(tema.id).respaldo}) 75% 50% / cover`,
              '--mb-acento': p.acento,
              '--mb-sobre': p.sobreAcento,
              '--mb-texto': p.texto,
              '--mb-sec': p.secundario,
              '--mb-promo': p.promo,
              '--mb-sobre-promo': p.sobrePromo,
              '--mb-fuente': tema.fuente,
            }}
          >
            <p class="mini-banner__barra">{vista.barra[verEn]}</p>
            <div class="mini-banner__cuerpo">
              <p class="mini-banner__titulo">{vista.titulo[verEn]}</p>
              <p class="mini-banner__sub">{vista.subtitulo[verEn]}</p>
              <span class="mini-banner__boton">{vista.boton[verEn]}</span>
            </div>
          </div>
          <div class="editor-temas__acciones">
            <button
              type="button"
              class="boton-principal-grande"
              disabled={!listo || ocupado || hayErrores}
              onClick={guardar}
            >
              {ocupado ? t('accion.enviando') : t('admin.guardar')}
            </button>
            {editado && (
              <button type="button" class="boton-borde" disabled={ocupado} onClick={restaurar}>
                {t('temasAdmin.restaurar')}
              </button>
            )}
            <button type="button" class="enlace-boton" onClick={verEnTienda}>
              {t('temasAdmin.verTienda')}
            </button>
          </div>
          {aviso && (
            <p class="aviso-envio aviso-envio--listo" role="status">
              {aviso}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
