/**
 * Acceso denegado (wireframe Estados): la cuenta no tiene el rol que pide
 * el panel o la app del repartidor. Solo pasa en una tienda real; en la
 * demo todos los visitantes entran con su burbuja.
 */
import type { Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';

export default function AccesoDenegado({
  idioma,
  correo,
}: {
  idioma: Idioma;
  correo: string | null;
}) {
  const t = usarTraducciones(idioma);
  return (
    <div class="acceso-denegado" role="alert">
      <span class="acceso-denegado__icono" aria-hidden="true">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </span>
      <h1>{t('acceso.titulo')}</h1>
      <p>{correo ? formatear(t('acceso.texto'), { correo }) : t('acceso.sinSesion')}</p>
      <div class="acceso-denegado__acciones">
        <a class="boton-principal-grande" href={`/${idioma}/tienda/`}>
          {t('acceso.irTienda')}
        </a>
        <a class="boton-borde" href={`/${idioma}/tienda/entrar/`}>
          {t('acceso.otraCuenta')}
        </a>
      </div>
    </div>
  );
}
