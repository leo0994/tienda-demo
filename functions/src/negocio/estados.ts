/**
 * Máquina de estados del pedido (alcance.md, "Estados del pedido"):
 * Pendiente → Confirmado → Preparando → En camino o Listo para retirar
 * → Entregado; o Cancelado / No se pudo entregar.
 *
 * Sin Firebase, para probarla sola. La Function cambiarEstadoPedido la
 * usa para decidir si una acción se permite y qué cambia.
 */
import type { EstadoPedido, ModoEntrega } from './pedido';

export type Accion =
  | 'confirmar'
  | 'rechazarPago'
  | 'preparar'
  | 'listo'
  | 'salir'
  | 'entregar'
  | 'noEntregado'
  | 'cancelar'
  | 'entregarSinAlcohol';

export type Papel = 'admin' | 'repartidor';

interface Regla {
  desde: EstadoPedido[];
  hacia: EstadoPedido | null; // null: no cambia el estado (rechazarPago)
  papeles: Papel[];
  modo?: ModoEntrega;
}

export const reglas: Record<Accion, Regla> = {
  confirmar: { desde: ['pendiente'], hacia: 'confirmado', papeles: ['admin'] },
  rechazarPago: { desde: ['pendiente'], hacia: null, papeles: ['admin'] },
  preparar: { desde: ['confirmado'], hacia: 'preparando', papeles: ['admin'] },
  listo: { desde: ['preparando'], hacia: 'listo_retiro', papeles: ['admin'], modo: 'retiro' },
  salir: {
    desde: ['confirmado', 'preparando'],
    hacia: 'en_camino',
    papeles: ['admin', 'repartidor'],
    modo: 'domicilio',
  },
  entregar: {
    desde: ['en_camino', 'listo_retiro'],
    hacia: 'entregado',
    papeles: ['admin', 'repartidor'],
  },
  noEntregado: {
    desde: ['en_camino'],
    hacia: 'no_entregado',
    papeles: ['admin', 'repartidor'],
    modo: 'domicilio',
  },
  // Sin cédula y con licor (wireframe RepartidorNoEntregado): se entrega
  // lo que no es alcohol. PENDIENTE: ajustar el cobro y devolver el licor
  // al stock; la regla por defecto la define cada comercio.
  entregarSinAlcohol: {
    desde: ['en_camino'],
    hacia: 'entregado',
    papeles: ['admin', 'repartidor'],
    modo: 'domicilio',
  },
  cancelar: {
    desde: ['pendiente', 'confirmado', 'preparando', 'listo_retiro'],
    hacia: 'cancelado',
    papeles: ['admin'],
  },
};

export type MotivoError =
  'accion_invalida' | 'transicion_invalida' | 'sin_permiso' | 'falta_cedula' | 'falta_motivo';

export class ErrorEstado extends Error {
  constructor(readonly codigo: MotivoError) {
    super(codigo);
  }
}

export interface PedidoParaEstado {
  estado: EstadoPedido;
  entrega: { modo: ModoEntrega };
  llevaAlcohol: boolean;
  pago: { metodo: string; estado: string };
}

export interface Opciones {
  /** El repartidor confirma que vio la cédula (pedidos con alcohol). */
  cedulaVerificada?: boolean;
  /** Motivo de "No se pudo entregar" o de la cancelación. */
  motivo?: string;
}

/** ¿El stock ya se descontó? Pasa al confirmar (alcance.md, "Stock"). */
export function stockDescontado(estado: EstadoPedido): boolean {
  return !['pendiente', 'cancelado'].includes(estado);
}

/**
 * Revisa una acción y devuelve el estado nuevo. Lanza ErrorEstado si no
 * se puede. `papeles` son los papeles que tiene quien la pide (en la
 * demo, el visitante tiene los dos).
 */
export function aplicarAccion(
  pedido: PedidoParaEstado,
  accion: string,
  papeles: Papel[],
  opciones: Opciones = {},
): { estado: EstadoPedido; devolverStock: boolean; descontarStock: boolean } {
  const regla = reglas[accion as Accion];
  if (!regla) throw new ErrorEstado('accion_invalida');
  if (!regla.papeles.some((p) => papeles.includes(p))) throw new ErrorEstado('sin_permiso');
  if (!regla.desde.includes(pedido.estado)) throw new ErrorEstado('transicion_invalida');
  if (regla.modo && regla.modo !== pedido.entrega.modo)
    throw new ErrorEstado('transicion_invalida');
  if (accion === 'entregar' && pedido.llevaAlcohol && !opciones.cedulaVerificada) {
    throw new ErrorEstado('falta_cedula');
  }
  if (accion === 'noEntregado' && !opciones.motivo?.trim()) throw new ErrorEstado('falta_motivo');
  if (accion === 'entregarSinAlcohol' && !pedido.llevaAlcohol)
    throw new ErrorEstado('transicion_invalida');

  const estado = regla.hacia ?? pedido.estado;
  return {
    estado,
    descontarStock: accion === 'confirmar',
    // PENDIENTE: en "No se pudo entregar" el producto vuelve a la tienda;
    // por ahora el stock se devuelve solo al cancelar.
    devolverStock: accion === 'cancelar' && stockDescontado(pedido.estado),
  };
}

export type AccionCliente = 'reenviarComprobante' | 'pagarAlRecibir' | 'cancelar';

/**
 * Lo que el cliente puede hacer con su pedido (wireframe PagoRechazado):
 * mientras está pendiente, cancelarlo; si la tienda rechazó el
 * comprobante, subir otro o pasarse a pagar al recibir.
 */
export function aplicarAccionCliente(
  pedido: PedidoParaEstado,
  accion: string,
): { estado: EstadoPedido; pago?: { metodo: string; estado: string } } {
  if (pedido.estado !== 'pendiente') throw new ErrorEstado('transicion_invalida');
  const rechazado = pedido.pago.estado === 'rechazado';
  switch (accion) {
    case 'cancelar':
      return { estado: 'cancelado' };
    case 'reenviarComprobante':
      if (!rechazado) throw new ErrorEstado('transicion_invalida');
      return { estado: 'pendiente', pago: { metodo: 'sinpe', estado: 'por_revisar' } };
    case 'pagarAlRecibir':
      if (!rechazado) throw new ErrorEstado('transicion_invalida');
      return {
        estado: 'pendiente',
        pago: {
          metodo: pedido.entrega.modo === 'domicilio' ? 'datafono' : 'tienda',
          estado: 'al_recibir',
        },
      };
    default:
      throw new ErrorEstado('accion_invalida');
  }
}
