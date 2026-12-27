import { describe, expect, it } from 'vitest';
import {
  aplicarAccion,
  aplicarAccionCliente,
  ErrorEstado,
  type PedidoParaEstado,
} from '../functions/src/negocio/estados';

const base: PedidoParaEstado = {
  estado: 'pendiente',
  entrega: { modo: 'domicilio' },
  llevaAlcohol: false,
  pago: { metodo: 'sinpe', estado: 'por_revisar' },
};
const admin = ['admin'] as const;
const moto = ['repartidor'] as const;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErrorEstado) return e.codigo;
    throw e;
  }
  return 'sin_error';
}

describe('máquina de estados del pedido', () => {
  it('recorre el camino feliz a domicilio', () => {
    let p = { ...base };
    for (const [accion, papeles, esperado] of [
      ['confirmar', admin, 'confirmado'],
      ['preparar', admin, 'preparando'],
      ['salir', moto, 'en_camino'],
      ['entregar', moto, 'entregado'],
    ] as const) {
      p = { ...p, estado: aplicarAccion(p, accion, [...papeles]).estado };
      expect(p.estado).toBe(esperado);
    }
  });

  it('descuenta stock solo al confirmar y lo devuelve al cancelar uno confirmado', () => {
    expect(aplicarAccion(base, 'confirmar', ['admin']).descontarStock).toBe(true);
    expect(aplicarAccion(base, 'cancelar', ['admin']).devolverStock).toBe(false);
    expect(
      aplicarAccion({ ...base, estado: 'preparando' }, 'cancelar', ['admin']).devolverStock,
    ).toBe(true);
  });

  it('el repartidor no puede confirmar ni cancelar', () => {
    expect(error(() => aplicarAccion(base, 'confirmar', ['repartidor']))).toBe('sin_permiso');
    expect(error(() => aplicarAccion(base, 'cancelar', ['repartidor']))).toBe('sin_permiso');
  });

  it('no salta estados', () => {
    expect(error(() => aplicarAccion(base, 'entregar', ['admin']))).toBe('transicion_invalida');
    expect(
      error(() => aplicarAccion({ ...base, estado: 'entregado' }, 'cancelar', ['admin'])),
    ).toBe('transicion_invalida');
  });

  it('un retiro no sale en moto; uno a domicilio no queda "listo para retirar"', () => {
    const retiro = { ...base, estado: 'preparando' as const, entrega: { modo: 'retiro' as const } };
    expect(error(() => aplicarAccion(retiro, 'salir', ['admin']))).toBe('transicion_invalida');
    expect(aplicarAccion(retiro, 'listo', ['admin']).estado).toBe('listo_retiro');
    expect(error(() => aplicarAccion({ ...base, estado: 'preparando' }, 'listo', ['admin']))).toBe(
      'transicion_invalida',
    );
  });

  it('pide la cédula para entregar alcohol y un motivo si no se entregó', () => {
    const conAlcohol = { ...base, estado: 'en_camino' as const, llevaAlcohol: true };
    expect(error(() => aplicarAccion(conAlcohol, 'entregar', ['repartidor']))).toBe('falta_cedula');
    expect(
      aplicarAccion(conAlcohol, 'entregar', ['repartidor'], { cedulaVerificada: true }).estado,
    ).toBe('entregado');
    expect(error(() => aplicarAccion(conAlcohol, 'noEntregado', ['repartidor']))).toBe(
      'falta_motivo',
    );
  });

  it('sin cédula, puede entregar solo lo que no es alcohol', () => {
    const enCamino = { ...base, estado: 'en_camino' as const };
    expect(error(() => aplicarAccion(enCamino, 'entregarSinAlcohol', ['repartidor']))).toBe(
      'transicion_invalida',
    );
    expect(
      aplicarAccion({ ...enCamino, llevaAlcohol: true }, 'entregarSinAlcohol', ['repartidor'])
        .estado,
    ).toBe('entregado');
  });

  it('rechazar el pago deja el pedido pendiente', () => {
    expect(aplicarAccion(base, 'rechazarPago', ['admin']).estado).toBe('pendiente');
  });
});

describe('acciones del cliente', () => {
  const rechazado = { ...base, pago: { metodo: 'sinpe', estado: 'rechazado' } };

  it('con el comprobante rechazado puede subir otro o pagar al recibir', () => {
    expect(aplicarAccionCliente(rechazado, 'reenviarComprobante').pago).toEqual({
      metodo: 'sinpe',
      estado: 'por_revisar',
    });
    expect(aplicarAccionCliente(rechazado, 'pagarAlRecibir').pago).toEqual({
      metodo: 'datafono',
      estado: 'al_recibir',
    });
    const retiro = { ...rechazado, entrega: { modo: 'retiro' as const } };
    expect(aplicarAccionCliente(retiro, 'pagarAlRecibir').pago?.metodo).toBe('tienda');
  });

  it('solo cancela mientras está pendiente', () => {
    expect(aplicarAccionCliente(base, 'cancelar').estado).toBe('cancelado');
    expect(error(() => aplicarAccionCliente({ ...base, estado: 'confirmado' }, 'cancelar'))).toBe(
      'transicion_invalida',
    );
  });

  it('no cambia el pago si no fue rechazado', () => {
    expect(error(() => aplicarAccionCliente(base, 'pagarAlRecibir'))).toBe('transicion_invalida');
  });
});
