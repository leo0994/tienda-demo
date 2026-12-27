import { describe, expect, it } from 'vitest';
import { productos } from '../src/datos/semilla';
import { aplicarAjustes, validarEdicion } from '../src/lib/ajustes';

const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;

describe('ajustes del admin', () => {
  it('mezcla los cambios del visitante sobre el catálogo base', () => {
    const editado = { ...ron, destacado: false };
    const vista = aplicarAjustes(productos, new Map([[ron.id, editado]]));
    expect(vista.find((p) => p.id === ron.id)!.destacado).toBe(false);
    expect(vista).toHaveLength(productos.length);
    // El catálogo base no se toca
    expect(ron.destacado).toBe(true);
  });

  it('acepta precio y oferta válidos', () => {
    const pres = ron.presentaciones.map((p, i) =>
      i === 0 ? { ...p, precio: 15000, precioOferta: 9900 } : p,
    );
    const r = validarEdicion(ron, { ...ron, presentaciones: pres });
    expect(r.ok && r.producto.presentaciones[0]!.precioOferta).toBe(9900);
  });

  it('rechaza ofertas iguales o mayores al precio y precios con decimales', () => {
    const conOfertaMala = ron.presentaciones.map((p) => ({ ...p, precioOferta: p.precio }));
    expect(validarEdicion(ron, { ...ron, presentaciones: conOfertaMala })).toMatchObject({
      ok: false,
      error: 'oferta_invalida',
    });
    const conDecimal = ron.presentaciones.map((p) => ({ ...p, precio: 1200.5 }));
    expect(validarEdicion(ron, { ...ron, presentaciones: conDecimal })).toMatchObject({
      ok: false,
      error: 'precio_invalido',
    });
  });

  it('no deja cambiar el nombre ni el código de barras', () => {
    const tramposo = {
      ...ron,
      nombre: { es: 'Otro', en: 'Other' },
      presentaciones: [{ ...ron.presentaciones[0]!, codigoBarras: '123' }],
    };
    const r = validarEdicion(ron, tramposo);
    expect(r.ok && r.producto.nombre.es).toBe(ron.nombre.es);
    expect(r.ok && r.producto.presentaciones.map((p) => p.codigoBarras)).toEqual(
      ron.presentaciones.map((p) => p.codigoBarras),
    );
  });
});
