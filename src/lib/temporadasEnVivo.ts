/**
 * Aplica en la tienda los textos de los temas que el visitante editó en
 * Panel → Temas (demo). El banner y la barra de promos son HTML estático,
 * así que se cambia el texto de los elementos marcados con
 * [data-texto-temporada="tema.campo"], guardando el original para poder
 * volver a él.
 */
import { effect } from '@preact/signals';
import type { CampoEditable } from '@/datos/temporadas';
import type { Idioma } from '@/i18n/ui';
import { ajustesTemporadas } from '@/lib/ajustesEnVivo';

effect(() => {
  const cambios = ajustesTemporadas.value;
  const idioma = (document.documentElement.lang || 'es') as Idioma;
  document.querySelectorAll<HTMLElement>('[data-texto-temporada]').forEach((el) => {
    const [tema, campo] = (el.dataset.textoTemporada ?? '').split('.') as [string, CampoEditable];
    if (el.dataset.original === undefined) el.dataset.original = el.textContent ?? '';
    const nuevo = cambios.get(tema)?.[campo]?.[idioma === 'en' ? 'en' : 'es'];
    el.textContent = nuevo || el.dataset.original;
  });
});
