import { describe, expect, it } from 'vitest';
import { aCsv, calcularResumen, inicioDePeriodo, type PedidoResumen } from '../src/lib/resumen';

const hoy = new Date(2026, 11, 27, 15, 0);
const hace = (dias: number, hora = 10) => new Date(2026, 11, 27 - dias, hora).getTime();

function pedido(cambios: Partial<PedidoResumen>): PedidoResumen {
  return {
    numero: 1001,
    creadoEnMs: hace(0),
    estado: 'entregado',
    total: 10000,
    cliente: { nombre: 'Ana', telefono: '88888888' },
    entrega: { modo: 'domicilio' },
    pago: { metodo: 'sinpe' },
    lineas: [{ productoId: 'ron', nombre: { es: 'Ron' }, cantidad: 2, precioUnitario: 5000 }],
    ...cambios,
  };
}

describe('resumen de ventas', () => {
  const pedidos = [
    pedido({}),
    pedido({
      numero: 1002,
      total: 6000,
      entrega: { modo: 'retiro' },
      pago: { metodo: 'tienda' },
      creadoEnMs: hace(0, 21),
    }),
    pedido({ numero: 1003, estado: 'cancelado', total: 99999 }),
    pedido({
      numero: 1004,
      creadoEnMs: hace(3),
      cliente: { nombre: 'Beto', telefono: '87777777' },
    }),
  ];

  it('suma ventas y pedidos del día sin contar los cancelados', () => {
    const r = calcularResumen(pedidos, inicioDePeriodo('hoy', hoy));
    expect(r.ventas).toBe(16000);
    expect(r.pedidos).toBe(2);
    expect(r.ticketPromedio).toBe(8000);
    expect(r.porHora[10]).toBe(1);
    expect(r.porHora[21]).toBe(1);
    expect(r.domicilioPct).toBe(50);
  });

  it('cuenta clientes nuevos por su primer pedido', () => {
    expect(calcularResumen(pedidos, inicioDePeriodo('hoy', hoy)).clientesNuevos).toBe(1);
    expect(calcularResumen(pedidos, inicioDePeriodo('semana', hoy)).clientesNuevos).toBe(2);
  });

  it('ordena los más vendidos por unidades', () => {
    const r = calcularResumen(pedidos, inicioDePeriodo('semana', hoy));
    expect(r.masVendidos[0]).toEqual({ nombre: { es: 'Ron' }, unidades: 6 });
  });

  it('exporta un CSV que Excel entiende', () => {
    const csv = aCsv([pedido({ cliente: { nombre: 'Ana; "la del 5"', telefono: '8' } })]);
    expect(csv.startsWith('\uFEFFPedido;Fecha')).toBe(true);
    expect(csv).toContain('"Ana; ""la del 5"""');
  });
});
