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
    expect(css).toContain(`:root[data-temporada='navidad']{--fondo:${paletas.navidad.claro.fondo}`);
    expect(css).toContain(
      `:root[data-temporada='halloween'][data-tema='oscuro']{--fondo:${paletas.halloween.oscuro.fondo}`,
    );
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

describe('contraste de las paletas (WCAG AA)', () => {
  // Luminancia relativa y relación de contraste, como las define WCAG 2
  const luz = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contraste = (a: string, b: string) => {
    const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
    return (x! + 0.05) / (y! + 0.05);
  };
  const parejas = [
    ['texto', 'fondo', 7],
    ['texto', 'superficie', 7],
    ['texto', 'cielo1', 7],
    ['secundario', 'fondo', 4.5],
    ['secundario', 'superficie', 4.5],
    ['secundario', 'cielo1', 4.5],
    ['sobreAcento', 'acento', 4.5],
    ['sobrePromo', 'promo', 4.5],
    ['acento', 'superficie', 3],
  ] as const;

  it('todo texto se lee sobre su fondo en los dos modos', () => {
    const fallas: string[] = [];
    for (const [tema, modos] of Object.entries(paletas)) {
      for (const [modo, p] of Object.entries(modos)) {
        for (const [a, b, minimo] of parejas) {
          const r = contraste(p[a], p[b]);
          if (r < minimo) fallas.push(`${tema} ${modo}: ${a}/${b} ${r.toFixed(2)} < ${minimo}`);
        }
      }
    }
    expect(fallas).toEqual([]);
  });
});
