import { describe, expect, it } from 'vitest';
import { cssTemporadas, diasHasta, paletas, temaPorFecha } from '../src/lib/temas';

describe('temas de temporada', () => {
  it('elige el tema según la fecha', () => {
    expect(temaPorFecha(new Date(2026, 11, 26))).toBe('navidad');
    expect(temaPorFecha(new Date(2027, 0, 3))).toBe('navidad'); // cruza el año
    expect(temaPorFecha(new Date(2026, 9, 31))).toBe('halloween');
    expect(temaPorFecha(new Date(2026, 8, 15))).toBe('patrias');
    expect(temaPorFecha(new Date(2027, 1, 14))).toBe('amor');
    expect(temaPorFecha(new Date(2026, 7, 15))).toBe('madre');
    expect(temaPorFecha(new Date(2026, 5, 21))).toBe('padre');
    expect(temaPorFecha(new Date(2026, 9, 1))).toBe('halloween');
    expect(temaPorFecha(new Date(2026, 10, 1))).toBe('halloween');
    expect(temaPorFecha(new Date(2026, 6, 1))).toBe('clasico');
  });

  it('cada tema trae paleta clara y oscura', () => {
    for (const { claro, oscuro } of Object.values(paletas)) {
      for (const p of [claro, oscuro]) {
        for (const color of Object.values(p)) expect(color).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('genera el CSS de cada temporada sin tocar el dorado de marca', () => {
    const css = cssTemporadas();
    expect(css).toContain(":root[data-temporada='navidad']{--fondo:#fbf8f1");
    expect(css).toContain(":root[data-temporada='halloween'][data-tema='oscuro']{--fondo:#0d0907");
    expect(css).toContain('@media (prefers-color-scheme:dark)');
    expect(css).not.toContain('--marca:');
  });

  it('cuenta los días que faltan, cruzando el año', () => {
    expect(diasHasta(new Date(2026, 11, 20, 15), 12, 25)).toBe(5);
    expect(diasHasta(new Date(2026, 11, 25), 12, 25)).toBe(0);
    expect(diasHasta(new Date(2026, 11, 28), 12, 25)).toBe(362);
  });
});

describe('contenido de las temporadas', () => {
  it('cada tarjeta especial apunta a un producto que existe', async () => {
    const { contenidoTemporadas } = await import('../src/datos/temporadas');
    const { obtenerProductos } = await import('../src/lib/catalogo');
    const ids = new Set(obtenerProductos().map((p) => p.id));
    for (const c of Object.values(contenidoTemporadas)) {
      for (const k of c.especial.tarjetas) if (k.producto) expect(ids).toContain(k.producto);
    }
  });
});

describe('textos editables de los temas', () => {
  it('pide los dos idiomas y respeta el largo máximo', async () => {
    const { contenidoTemporadas, textosDe, validarTextosTemporada } =
      await import('../src/datos/temporadas');
    const base = textosDe(contenidoTemporadas.navidad);
    expect(validarTextosTemporada(base)).toEqual({});
    const mal = { ...base, titulo: { es: '', en: 'x'.repeat(41) } };
    expect(validarTextosTemporada(mal)).toEqual({ 'titulo.es': 'vacio', 'titulo.en': 'largo' });
  });

  it('los textos originales de todos los temas son válidos', async () => {
    const { contenidoTemporadas, textosDe, validarTextosTemporada } =
      await import('../src/datos/temporadas');
    for (const c of Object.values(contenidoTemporadas)) {
      expect(validarTextosTemporada(textosDe(c))).toEqual({});
    }
  });
});
