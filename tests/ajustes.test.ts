import { describe, expect, it } from 'vitest';
import { productos } from '../src/datos/semilla';
import {
  aplicarAjustes,
  codigoInterno,
  validarEdicion,
  validarProductoCompleto,
} from '../src/lib/ajustes';
import { esEan13Valido } from '../src/lib/modelo';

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

describe('formulario completo de producto', () => {
  const secciones = ['licores', 'cervezas', 'vinos'];

  it('deja cambiar textos, marca y secciones, sin tocar id ni códigos', () => {
    const editado = {
      ...ron,
      id: 'otro-id',
      nombre: { es: ' Ron Tucán Reserva ', en: 'Tucán Reserve Rum' },
      marca: 'Tucán',
      seccionIds: ['licores', 'inventada'],
    };
    const r = validarProductoCompleto(ron, editado, secciones);
    expect(r.ok && r.producto.id).toBe(ron.id);
    expect(r.ok && r.producto.nombre.es).toBe('Ron Tucán Reserva');
    expect(r.ok && r.producto.seccionIds).toEqual(['licores']);
  });

  it('exige nombre, una sección y una presentación', () => {
    expect(
      validarProductoCompleto(ron, { ...ron, nombre: { es: ' ', en: '' } }, secciones),
    ).toMatchObject({
      error: 'nombre_vacio',
    });
    expect(validarProductoCompleto(ron, { ...ron, seccionIds: [] }, secciones)).toMatchObject({
      error: 'sin_seccion',
    });
    expect(validarProductoCompleto(ron, { ...ron, presentaciones: [] }, secciones)).toMatchObject({
      error: 'sin_presentacion',
    });
  });

  it('acepta una presentación nueva con código interno válido', () => {
    const codigo = codigoInterno(() => 0.12345678);
    expect(esEan13Valido(codigo)).toBe(true);
    expect(codigo.startsWith('200')).toBe(true);
    const nueva = {
      codigoBarras: codigo,
      nombre: { es: 'Botella 375 ml', en: '375 ml bottle' },
      precio: 7900,
      precioOferta: null,
      disponible: true,
    };
    const r = validarProductoCompleto(
      ron,
      { ...ron, presentaciones: [...ron.presentaciones, nueva] },
      secciones,
    );
    expect(r.ok && r.producto.presentaciones).toHaveLength(3);
  });
});
