/** Qué acciones ofrece el panel según el estado del pedido. */
import type { ClaveUI } from '@/i18n/ui';
import type { Pedido } from '@/lib/pedidos';

export interface AccionPanel {
  accion: string;
  clave: ClaveUI;
  principal?: boolean;
}

export function accionesDelPedido(p: Pedido): AccionPanel[] {
  const domicilio = p.entrega.modo === 'domicilio';
  const lista: AccionPanel[] = [];
  switch (p.estado) {
    case 'pendiente':
      lista.push({
        accion: 'confirmar',
        clave: p.pago.metodo === 'sinpe' ? 'detalle.confirmarPago' : 'accion.confirmar',
        principal: true,
      });
      if (p.pago.metodo === 'sinpe' && p.pago.estado === 'por_revisar') {
        lista.push({ accion: 'rechazarPago', clave: 'accion.rechazarPago' });
      }
      break;
    case 'confirmado':
      lista.push({ accion: 'preparar', clave: 'accion.preparar', principal: true });
      if (domicilio) lista.push({ accion: 'salir', clave: 'accion.salir' });
      break;
    case 'preparando':
      lista.push(
        domicilio
          ? { accion: 'salir', clave: 'accion.salir', principal: true }
          : { accion: 'listo', clave: 'accion.listo', principal: true },
      );
      break;
    case 'en_camino':
    case 'listo_retiro':
      lista.push({ accion: 'entregar', clave: 'accion.entregar', principal: true });
      break;
  }
  return lista;
}

export function sePuedeCancelar(p: Pedido): boolean {
  return ['pendiente', 'confirmado', 'preparando', 'listo_retiro'].includes(p.estado);
}

export function rutaDetalle(idioma: string, id: string): string {
  return `/${idioma}/admin/pedido/?id=${id}`;
}
