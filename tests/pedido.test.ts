import { describe, expect, it } from 'vitest';
import {
  calcularPedido,
  distanciaKm,
  ErrorPedido,
  validarEntrada,
  type EntradaPedido,
} from '../functions/src/negocio/pedido';
import { configTienda, inventario, productos } from '../src/datos/semilla';

const mapaProductos = new Map(productos.map((p) => [p.id, p]));
const mapaInventario = new Map(inventario.map((i) => [i.id, i]));
const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;
const ron750 = ron.presentaciones[0]!; // ₡14 500 en oferta a ₡12 900
const hielo = productos.find((p) => p.id === 'hielo-glaciar')!;

// ~1 km al norte de la tienda
const cerca = { lat: configTienda.ubicacion.lat + 0.009, lng: configTienda.ubicacion.lng };
const lejos = { lat: configTienda.ubicacion.lat + 0.2, lng: configTienda.ubicacion.lng };

function entrada(cambios: Partial<EntradaPedido> = {}): EntradaPedido {
  return {
    lineas: [{ productoId: ron.id, codigoBarras: ron750.codigoBarras, cantidad: 1 }],
    entrega: { modo: 'domicilio', ubicacion: cerca },
    cliente: { nombre: 'Ana', telefono: '88888888' },
    pago: { metodo: 'datafono' },
    ...cambios,
  };
}

function calcular(e: EntradaPedido, config = configTienda) {
  return calcularPedido(config, mapaProductos, mapaInventario, e);
}

function codigoDe(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    if (error instanceof ErrorPedido) return error.codigo;
    throw error;
  }
  return 'sin_error';
}

describe('distancia', () => {
  it('mide unos 111 km por grado de latitud', () => {
    expect(distanciaKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.2, 0);
  });
});

describe('calcularPedido', () => {
  it('usa el precio de oferta y suma el envío por distancia', () => {
    const p = calcular(entrada());
    expect(p.subtotal).toBe(12900);
    expect(p.ahorro).toBe(1600);
    // 1 km × 1.3 = 1.3 km → 1000 + 300 × 1.3 = 1390 → redondeado a 1400
    expect(p.envio).toBe(1400);
    expect(p.total).toBe(14300);
    expect(p.llevaAlcohol).toBe(true);
  });

  it('da envío gratis desde el monto configurado', () => {
    const p = calcular(
      entrada({ lineas: [{ productoId: ron.id, codigoBarras: ron750.codigoBarras, cantidad: 2 }] }),
    );
    expect(p.subtotal).toBe(25800);
    expect(p.envio).toBe(0);
  });

  it('retiro en tienda no cobra envío ni pide ubicación', () => {
    const p = calcular(entrada({ entrega: { modo: 'retiro' } }));
    expect(p.envio).toBe(0);
    expect(p.distanciaKm).toBeNull();
  });

  it('junta líneas repetidas del mismo código', () => {
    const l = {
      productoId: hielo.id,
      codigoBarras: hielo.presentaciones[0]!.codigoBarras,
      cantidad: 2,
    };
    const p = calcular(entrada({ lineas: [l, l], entrega: { modo: 'retiro' } }));
    expect(p.lineas).toHaveLength(1);
    expect(p.lineas[0]!.cantidad).toBe(4);
  });

  it('rechaza lo que está fuera de cobertura', () => {
    expect(
      codigoDe(() => calcular(entrada({ entrega: { modo: 'domicilio', ubicacion: lejos } }))),
    ).toBe('fuera_de_cobertura');
  });

  it('pide la compra mínima para envío', () => {
    const l = {
      productoId: hielo.id,
      codigoBarras: hielo.presentaciones[0]!.codigoBarras,
      cantidad: 1,
    };
    expect(codigoDe(() => calcular(entrada({ lineas: [l] })))).toBe('compra_minima');
  });

  it('no vende más de lo que hay en inventario', () => {
    const fila = inventario.find((i) => i.cantidad > 0 && i.cantidad < 10)!;
    const l = {
      productoId: fila.productoId,
      codigoBarras: fila.codigoBarras,
      cantidad: fila.cantidad + 1,
    };
    expect(codigoDe(() => calcular(entrada({ lineas: [l], entrega: { modo: 'retiro' } })))).toBe(
      'sin_stock_suficiente',
    );
  });

  it('no vende productos agotados', () => {
    const agotado = inventario.find((i) => i.cantidad === 0)!;
    const l = { productoId: agotado.productoId, codigoBarras: agotado.codigoBarras, cantidad: 1 };
    expect(codigoDe(() => calcular(entrada({ lineas: [l], entrega: { modo: 'retiro' } })))).toBe(
      'agotado',
    );
  });

  it('respeta las entregas pausadas y el módulo de alcohol', () => {
    const pausada = { ...configTienda, entregas: { ...configTienda.entregas, pausadas: true } };
    expect(codigoDe(() => calcular(entrada(), pausada))).toBe('entregas_pausadas');
    const sinAlcohol = { ...configTienda, vendeAlcohol: false };
    expect(codigoDe(() => calcular(entrada(), sinAlcohol))).toBe('alcohol_no_permitido');
  });

  it('rechaza códigos que no existen (precios inventados por el navegador)', () => {
    const l = { productoId: ron.id, codigoBarras: '2009999999999', cantidad: 1 };
    expect(codigoDe(() => calcular(entrada({ lineas: [l] })))).toBe('producto_no_existe');
  });
});

describe('validarEntrada', () => {
  it('exige nombre y teléfono', () => {
    expect(
      codigoDe(() => validarEntrada({ ...entrada(), cliente: { nombre: 'A', telefono: '1' } })),
    ).toBe('datos_cliente');
  });

  it('exige comprobante para SINPE y no acepta datáfono al retirar', () => {
    expect(codigoDe(() => validarEntrada({ ...entrada(), pago: { metodo: 'sinpe' } }))).toBe(
      'pago_invalido',
    );
    expect(
      codigoDe(() =>
        validarEntrada({ ...entrada(), entrega: { modo: 'retiro' }, pago: { metodo: 'datafono' } }),
      ),
    ).toBe('pago_invalido');
  });

  it('limpia el teléfono', () => {
    expect(
      validarEntrada({ ...entrada(), cliente: { nombre: 'Ana', telefono: '8888-8888' } }).cliente
        .telefono,
    ).toBe('88888888');
  });
});
