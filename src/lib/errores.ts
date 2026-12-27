/** Traduce los errores de las Functions a un mensaje para el cliente. */
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import { formatoColones } from '@/lib/modelo';

export function mensajeDeError(error: unknown, idioma: Idioma): string {
  const t = usarTraducciones(idioma);
  const e = error as { message?: string; details?: Record<string, string | number> };
  const codigo = e?.message ?? '';
  const clave = `error.${codigo}` as ClaveUI;
  const texto = t(clave);
  if (!codigo || !texto) return t('error.general');
  const detalle = { ...(e.details ?? {}) };
  if (typeof detalle.minimo === 'number' && codigo === 'compra_minima') {
    detalle.minimo = formatoColones(detalle.minimo, idioma);
  }
  return formatear(texto, detalle);
}
