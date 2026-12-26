/**
 * Verificación de mayoría de edad al entrar (módulo vendeAlcohol).
 * Se recuerda en el navegador; la verificación real es la cédula al
 * entregar, que confirma el repartidor.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { usarTraducciones } from '@/i18n/utils';

const CLAVE = 'mayorDeEdad';

export default function VerificacionEdad({ idioma }: { idioma: Idioma }) {
  const t = usarTraducciones(idioma);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [rechazado, setRechazado] = useState(false);

  useEffect(() => {
    let confirmado = false;
    try {
      confirmado = localStorage.getItem(CLAVE) === 'si';
    } catch {
      // sin almacenamiento: se pregunta en cada visita
    }
    if (!confirmado) dialogo.current?.showModal();
  }, []);

  function confirmar() {
    try {
      localStorage.setItem(CLAVE, 'si');
    } catch {
      // sin almacenamiento
    }
    dialogo.current?.close();
  }

  return (
    <dialog
      ref={dialogo}
      class="dialogo-edad"
      aria-labelledby="edad-titulo"
      // Sin Escape: hay que responder la pregunta
      onCancel={(e) => e.preventDefault()}
    >
      <p class="dialogo-edad__icono" aria-hidden="true">
        18+
      </p>
      <h2 id="edad-titulo">{t('edad.titulo')}</h2>
      {rechazado ? (
        <p>{t('edad.salida')}</p>
      ) : (
        <>
          <p>{t('edad.texto')}</p>
          <div class="dialogo-edad__acciones">
            <button type="button" class="boton-principal-grande" onClick={confirmar}>
              {t('edad.si')}
            </button>
            <button type="button" class="boton-borde" onClick={() => setRechazado(true)}>
              {t('edad.no')}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
