import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import {
  diasHasta,
  hoyEnCostaRica,
  pascua,
  partidosDelAnio,
  proximoPartido,
  proximoRango,
  type ReglaDePagina,
  reglasDePagina,
  rangoDelAnio,
  temaPorFecha,
} from '../src/lib/calendario';
import { archivosBanner, cssTemporadas } from '../src/lib/temas';
import { conTira } from '../src/lib/ambiente/formas';
import { definiciones, temas } from '../src/temas/registro';
import type { DefinicionTema } from '../src/temas/tipos';

const paletas = Object.fromEntries(definiciones.map((d) => [d.id, d.paleta]));

describe('temas de temporada', () => {
  it('cada tema tiene su propio elenco: ningún dibujo se repite', () => {
    const dibujos = definiciones.flatMap(({ ambiente: a }) => [
      a.cuelga,
      a.vuela,
      a.asoma,
      a.salta,
      a.brota,
    ]);
    expect(new Set(dibujos).size).toBe(dibujos.length);
  });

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

  it('los temas nuevos entran en su fecha y respetan la prioridad', () => {
    expect(temaPorFecha(new Date(2026, 11, 31))).toBe('anio-nuevo'); // le gana a Navidad
    expect(temaPorFecha(new Date(2027, 0, 1))).toBe('anio-nuevo');
    expect(temaPorFecha(new Date(2027, 0, 10))).toBe('verano');
    expect(temaPorFecha(new Date(2027, 0, 25))).toBe('verano');
    expect(temaPorFecha(new Date(2027, 8, 9))).toBe('patrias');
    expect(temaPorFecha(new Date(2027, 4, 20))).toBe('clasico');
  });

  it('calcula las fechas que cambian cada año', () => {
    const dia = (f: Date) => [f.getFullYear(), f.getMonth() + 1, f.getDate()];
    expect(dia(pascua(2026))).toEqual([2026, 4, 5]);
    expect(dia(pascua(2027))).toEqual([2027, 3, 28]);
    expect(dia(pascua(2030))).toEqual([2030, 4, 21]);
    expect(temaPorFecha(new Date(2027, 2, 26))).toBe('semana-santa'); // Viernes Santo
    expect(temaPorFecha(new Date(2026, 10, 27))).toBe('black-friday');
    expect(temaPorFecha(new Date(2027, 10, 26))).toBe('black-friday');
    expect(
      rangoDelAnio({ tipo: 'movil', evento: 'dia-del-padre', antes: 0, despues: 0 }, 2027),
    ).toEqual({
      desde: 20270620,
      hasta: 20270620,
    });
  });

  it('usa el día de Costa Rica aunque el visitante esté en otro huso', () => {
    // 05:30 UTC del 1 de octubre todavía es 30 de setiembre en Costa Rica
    expect(hoyEnCostaRica(new Date('2026-10-01T05:30:00Z')).getDate()).toBe(30);
    expect(temaPorFecha(hoyEnCostaRica(new Date('2026-10-01T05:30:00Z')))).toBe('clasico');
    expect(temaPorFecha(hoyEnCostaRica(new Date('2026-10-01T06:30:00Z')))).toBe('halloween');
  });

  it('fútbol se activa el día antes y el día de cada partido', () => {
    expect(temaPorFecha(new Date(2027, 1, 26))).toBe('verano');
    expect(temaPorFecha(new Date(2027, 1, 27))).toBe('futbol'); // víspera del clásico
    expect(temaPorFecha(new Date(2027, 1, 28))).toBe('futbol');
    expect(temaPorFecha(new Date(2027, 2, 1))).toBe('verano');
    expect(temaPorFecha(new Date(2027, 4, 23))).toBe('futbol'); // final
    expect(proximoRango('navidad', new Date(2027, 0, 3))?.desde).toBe(20261201);
  });

  it('sin fechas cargadas, el fútbol vuelve los domingos de siempre', () => {
    // 2027 sí tiene fechas oficiales: esas mandan
    expect(partidosDelAnio(2027)).toHaveLength(5);
    expect(partidosDelAnio(2031).map((p) => p.fecha)).toEqual([
      '2031-01-19',
      '2031-02-23',
      '2031-04-20',
      '2031-05-25',
    ]);
    // Después del último partido del año, anuncia el primero del siguiente
    expect(proximoPartido(new Date(2027, 5, 1)).partido.fecha).toBe('2028-01-16');
  });

  it('el script de la página elige lo mismo que el calendario durante 60 años', () => {
    const reglas = reglasDePagina(2026);
    const toca = (r: ReglaDePagina, mesDia: number, dia: number) =>
      'f' in r
        ? r.f[0] <= r.f[1]
          ? mesDia >= r.f[0] && mesDia <= r.f[1]
          : mesDia >= r.f[0] || mesDia <= r.f[1]
        : r.d.some(([n, dura]) => dia >= n && dia <= n + dura);
    const vistos = new Set<string>();
    // Un año sí y otro no, todos los días
    for (let anio = 2026; anio <= 2086; anio += 2) {
      for (let i = 0; i < 365; i++) {
        const f = new Date(anio, 0, 1 + i);
        const dia = Date.UTC(anio, 0, 1 + i) / 86_400_000;
        const mesDia = (f.getMonth() + 1) * 100 + f.getDate();
        const tema = reglas.find((r) => toca(r, mesDia, dia))?.t ?? 'clasico';
        if (tema !== temaPorFecha(f)) expect.fail(`${f.toDateString()}: ${tema}`);
        vistos.add(`${anio} ${tema}`);
      }
    }
    // Todos los temas aparecen también en el último año
    for (const d of definiciones) expect(vistos.has(`2086 ${d.id}`), d.id).toBe(true);
  }, 30_000);

  it('anuncia el próximo partido y cuánto falta', () => {
    expect(proximoPartido(new Date(2027, 1, 28, 20))?.faltan).toBe(0);
    expect(proximoPartido(new Date(2027, 1, 27))?.partido.nombre.es).toBe('Clásico nacional');
    expect(proximoPartido(new Date(2027, 2, 1))?.partido.fecha).toBe('2027-04-18');
  });

  it('cada escenario tiene su imagen para computadora y celular', () => {
    for (const d of definiciones as readonly DefinicionTema[]) {
      if (!d.escenario) continue;
      for (const t of ['', '-mini'])
        expect(existsSync(`public/escenarios/${d.id}${t}.webp`), d.id + t).toBe(true);
    }
  });

  it('cada personaje en 3D tiene su tira de cuadros', () => {
    for (const nombre of conTira)
      expect(existsSync(`public/objetos/${nombre}.webp`), nombre).toBe(true);
  });

  it('cada tema tiene sus videos y su imagen de respaldo', () => {
    for (const tema of temas) {
      for (const ruta of Object.values(archivosBanner(tema))) {
        expect(existsSync(`public${ruta.split('?')[0]}`), ruta).toBe(true);
      }
    }
  });

  it('cada tema tiene nombre en los dos idiomas', async () => {
    const { ui } = await import('../src/i18n/ui');
    for (const tema of temas) {
      for (const textos of Object.values(ui)) expect(textos).toHaveProperty([`temporada.${tema}`]);
    }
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
      for (const id of c.coleccion) expect(ids).toContain(id);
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
