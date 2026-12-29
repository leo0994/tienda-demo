import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configTienda, inventario, productos, secciones } from '../src/datos/semilla';
import {
  digitoVerificadorEan13,
  esEan13Valido,
  formatoColones,
  rangoDePrecio,
} from '../src/lib/modelo';

describe('modelo', () => {
  it('cada producto de ejemplo tiene su render en los dos tamaños', () => {
    for (const { id, imagen } of productos) {
      expect(imagen).toBe(`/productos/${id}.webp`);
      for (const t of ['', '-mini'])
        expect(existsSync(`public/productos/${id}${t}.webp`), id + t).toBe(true);
    }
  });

  it('calcula el dígito verificador de un EAN-13', () => {
    // Ejemplo clásico de GS1: 400638133393 → 1
    expect(digitoVerificadorEan13('400638133393')).toBe(1);
    expect(esEan13Valido('4006381333931')).toBe(true);
    expect(esEan13Valido('4006381333932')).toBe(false);
  });

  it('da el rango de precio usando la oferta cuando existe', () => {
    const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;
    expect(rangoDePrecio(ron)).toEqual({ min: 12900, max: 18900 });
  });

  it('formatea colones', () => {
    expect(formatoColones(1250).replace(/\s/g, ' ')).toBe('₡1 250');
    expect(formatoColones(1250, 'en')).toBe('₡1,250');
  });
});

describe('datos de ejemplo', () => {
  const codigos = productos.flatMap((p) => p.presentaciones.map((x) => x.codigoBarras));
  const idsSeccion = new Set(secciones.map((s) => s.id));

  it('tiene alrededor de 100 productos', () => {
    expect(productos.length).toBeGreaterThanOrEqual(95);
  });

  it('no repite ids ni códigos de barras', () => {
    expect(new Set(productos.map((p) => p.id)).size).toBe(productos.length);
    expect(new Set(codigos).size).toBe(codigos.length);
  });

  it('usa códigos EAN-13 válidos de uso interno (prefijo 200)', () => {
    for (const c of codigos) {
      expect(c.startsWith('200')).toBe(true);
      expect(esEan13Valido(c)).toBe(true);
    }
  });

  it('pone cada producto en secciones que existen', () => {
    for (const p of productos) {
      expect(p.seccionIds.length).toBeGreaterThan(0);
      for (const s of p.seccionIds) expect(idsSeccion.has(s)).toBe(true);
    }
  });

  it('tiene todo en español e inglés', () => {
    for (const p of productos) {
      expect(p.nombre.es && p.nombre.en && p.descripcion.es && p.descripcion.en).toBeTruthy();
      for (const x of p.presentaciones) expect(x.nombre.es && x.nombre.en).toBeTruthy();
    }
  });

  it('usa precios enteros en colones y ofertas más baratas que el precio', () => {
    for (const x of productos.flatMap((p) => p.presentaciones)) {
      expect(Number.isInteger(x.precio) && x.precio > 0).toBe(true);
      if (x.precioOferta !== null) expect(x.precioOferta).toBeLessThan(x.precio);
    }
  });

  it('marca como alcohol solo lo de licores, cervezas y vinos (sin las 0.0)', () => {
    const cerveza00 = productos.find((p) => p.id === 'cerveza-trueno-sin-alcohol')!;
    expect(cerveza00.esAlcohol).toBe(false);
    for (const p of productos.filter((x) => x.esAlcohol)) {
      expect(p.seccionIds.some((s) => ['licores', 'cervezas', 'vinos'].includes(s))).toBe(true);
    }
  });

  it('tiene una fila de inventario por presentación, con algún agotado', () => {
    expect(inventario.length).toBe(codigos.length);
    expect(inventario.every((i) => i.sucursalId === configTienda.sucursalPrincipal)).toBe(true);
    const agotado = inventario.find((i) => i.cantidad === 0)!;
    const pres = productos
      .find((p) => p.id === agotado.productoId)!
      .presentaciones.find((x) => x.codigoBarras === agotado.codigoBarras)!;
    expect(pres.disponible).toBe(false);
  });

  it('arranca en modo demo con venta de alcohol', () => {
    expect(configTienda.modoDemo).toBe(true);
    expect(configTienda.vendeAlcohol).toBe(true);
  });
});
