import { beforeEach, describe, expect, it } from 'vitest';
import {
  agregar,
  cambiarCantidad,
  lineas,
  totalUnidades,
  vaciar,
  volverAPedir,
} from '../src/lib/carrito';
import { coincide, normalizar } from '../src/lib/texto';
import { formatear } from '../src/i18n/utils';

describe('carrito', () => {
  beforeEach(() => vaciar());

  it('suma unidades del mismo código en una sola línea', () => {
    agregar('ron', '2000000100012');
    agregar('ron', '2000000100012', 2);
    expect(lineas.value).toHaveLength(1);
    expect(totalUnidades.value).toBe(3);
  });

  it('quita la línea cuando la cantidad llega a cero', () => {
    agregar('ron', 'a');
    agregar('hielo', 'b');
    cambiarCantidad('a', 0);
    expect(lineas.value.map((l) => l.codigoBarras)).toEqual(['b']);
  });

  it('vuelve a pedir solo lo que sigue disponible', () => {
    const r = volverAPedir(
      [
        { productoId: 'ron', codigoBarras: 'a', cantidad: 2 },
        { productoId: 'pan', codigoBarras: 'b', cantidad: 1 },
      ],
      (id) => id === 'ron',
    );
    expect(r).toEqual({ agregados: 1, faltantes: 1 });
    expect(totalUnidades.value).toBe(2);
  });

  it('no pasa de 99 por línea', () => {
    agregar('hielo', 'b', 150);
    expect(totalUnidades.value).toBeLessThanOrEqual(99);
  });
});

describe('búsqueda', () => {
  it('ignora mayúsculas y tildes', () => {
    expect(normalizar('Panadería')).toBe('panaderia');
    expect(coincide('Galletas de Avena El Horno', 'avena horno')).toBe(true);
    expect(coincide('Ron Tucán Añejo', 'tucan anejo')).toBe(true);
    expect(coincide('Ron Tucán', 'vodka')).toBe(false);
  });
});

describe('formatear', () => {
  it('rellena variables', () => {
    expect(formatear('{n} productos', { n: 3 })).toBe('3 productos');
  });
});
