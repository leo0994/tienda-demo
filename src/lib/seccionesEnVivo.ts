/**
 * Aplica en el HTML de la tienda las secciones que el visitante editó en
 * la demo: oculta, renombra y reordena los enlaces del menú y los
 * círculos de "Comprá por sección". Las páginas son estáticas, así que
 * se hace en el navegador sobre los elementos con [data-seccion].
 */
import { effect } from '@preact/signals';
import type { Idioma } from '@/i18n/ui';
import { textoEn } from '@/i18n/utils';
import { ajustesSecciones } from '@/lib/ajustesEnVivo';

effect(() => {
  const cambios = ajustesSecciones.value;
  const idioma = (document.documentElement.lang || 'es') as Idioma;
  document.querySelectorAll<HTMLElement>('[data-seccion]').forEach((el) => {
    const s = cambios.get(el.dataset.seccion ?? '');
    const nombre = el.querySelector<HTMLElement>('[data-nombre-seccion]');
    if (!el.dataset.nombreOriginal && nombre) el.dataset.nombreOriginal = nombre.textContent ?? '';
    if (!s) {
      el.hidden = false;
      el.style.order = '';
      if (nombre && el.dataset.nombreOriginal) nombre.textContent = el.dataset.nombreOriginal;
      return;
    }
    el.hidden = !s.visible || (el.dataset.enInicio !== undefined && !s.enInicio);
    el.style.order = String(s.orden);
    if (nombre) nombre.textContent = textoEn(s.nombre, idioma);
  });
});
