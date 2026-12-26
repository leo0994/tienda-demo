import { describe, expect, it } from 'vitest';
import { idiomaDesdeUrl, textoEn, usarTraducciones } from '../src/i18n/utils';
import { ui } from '../src/i18n/ui';

describe('i18n', () => {
  it('lee el idioma de la URL y usa español por defecto', () => {
    expect(idiomaDesdeUrl(new URL('https://x.dev/en/tienda'))).toBe('en');
    expect(idiomaDesdeUrl(new URL('https://x.dev/es/'))).toBe('es');
    expect(idiomaDesdeUrl(new URL('https://x.dev/fr/'))).toBe('es');
  });

  it('traduce claves de la interfaz', () => {
    expect(usarTraducciones('en')('demo.verDemo')).toBe('Try the demo');
  });

  it('usa el español cuando falta la traducción del contenido', () => {
    expect(textoEn({ es: 'Hielo 2 kg' }, 'en')).toBe('Hielo 2 kg');
    expect(textoEn({ es: 'Hielo', en: 'Ice' }, 'en')).toBe('Ice');
  });

  it('tiene las mismas claves en los dos idiomas', () => {
    expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.es).sort());
  });
});

describe('rutaEnIdioma', () => {
  it('cambia el idioma conservando la página', async () => {
    const { rutaEnIdioma } = await import('../src/i18n/utils');
    expect(rutaEnIdioma(new URL('https://x.dev/es/admin/'), 'en')).toBe('/en/admin/');
    expect(rutaEnIdioma(new URL('https://x.dev/en/'), 'es')).toBe('/es/');
    expect(rutaEnIdioma(new URL('https://x.dev/'), 'en')).toBe('/en/');
  });
});
