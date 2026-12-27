/**
 * Cálculos del resumen de ventas (wireframe AdminResumen). Puro, sin
 * Firebase: recibe los pedidos ya leídos y devuelve las cifras.
 */
import type { TextoBilingue } from '@/i18n/utils';

export interface PedidoResumen {
  numero: number;
  creadoEnMs: number;
  estado: string;
  total: number;
  cliente: { nombre: string; telefono: string };
  entrega: { modo: 'domicilio' | 'retiro' };
  pago: { metodo: string };
  lineas: { productoId: string; nombre: TextoBilingue; cantidad: number; precioUnitario: number }[];
}

export type Periodo = 'hoy' | 'semana' | 'mes';

/** Inicio del periodo, en hora local: hoy a las 00:00, hace 7 días o el día 1. */
export function inicioDePeriodo(periodo: Periodo, ahora = new Date()): Date {
  const inicio = new Date(ahora);
  inicio.setHours(0, 0, 0, 0);
  if (periodo === 'semana') inicio.setDate(inicio.getDate() - 6);
  if (periodo === 'mes') inicio.setDate(1);
  return inicio;
}

export interface Resumen {
  ventas: number;
  pedidos: number;
  ticketPromedio: number;
  clientesNuevos: number;
  porHora: number[];
  masVendidos: { nombre: TextoBilingue; unidades: number }[];
  domicilioPct: number;
  sinpePct: number;
}

const porcentaje = (parte: number, total: number) =>
  total === 0 ? 0 : Math.round((parte / total) * 100);

export function calcularResumen(todos: PedidoResumen[], desde: Date): Resumen {
  const enPeriodo = todos.filter(
    (p) => p.creadoEnMs >= desde.getTime() && p.estado !== 'cancelado',
  );
  const ventas = enPeriodo.reduce((s, p) => s + p.total, 0);

  // Cliente nuevo: su primer pedido (de todos los que hay) cae en el periodo
  const primero = new Map<string, number>();
  for (const p of todos) {
    const previo = primero.get(p.cliente.telefono);
    if (previo === undefined || p.creadoEnMs < previo)
      primero.set(p.cliente.telefono, p.creadoEnMs);
  }
  const clientesNuevos = [...primero.values()].filter((ms) => ms >= desde.getTime()).length;

  const porHora = Array.from({ length: 24 }, () => 0);
  for (const p of enPeriodo) porHora[new Date(p.creadoEnMs).getHours()]! += 1;

  const unidades = new Map<string, { nombre: TextoBilingue; unidades: number }>();
  for (const l of enPeriodo.flatMap((p) => p.lineas)) {
    const actual = unidades.get(l.productoId) ?? { nombre: l.nombre, unidades: 0 };
    actual.unidades += l.cantidad;
    unidades.set(l.productoId, actual);
  }

  return {
    ventas,
    pedidos: enPeriodo.length,
    ticketPromedio: enPeriodo.length ? Math.round(ventas / enPeriodo.length) : 0,
    clientesNuevos,
    porHora,
    masVendidos: [...unidades.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 5),
    domicilioPct: porcentaje(
      enPeriodo.filter((p) => p.entrega.modo === 'domicilio').length,
      enPeriodo.length,
    ),
    sinpePct: porcentaje(
      enPeriodo.filter((p) => p.pago.metodo === 'sinpe').length,
      enPeriodo.length,
    ),
  };
}

/** CSV que abre Excel: separado por punto y coma, con BOM para las tildes. */
export function aCsv(pedidos: PedidoResumen[]): string {
  const filas = [
    ['Pedido', 'Fecha', 'Cliente', 'Teléfono', 'Entrega', 'Pago', 'Estado', 'Total'],
    ...pedidos.map((p) => [
      String(p.numero),
      new Date(p.creadoEnMs).toLocaleString('es-CR'),
      p.cliente.nombre,
      p.cliente.telefono,
      p.entrega.modo,
      p.pago.metodo,
      p.estado,
      String(p.total),
    ]),
  ];
  const celda = (v: string) => (/[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return '\uFEFF' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
}
