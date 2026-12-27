/** Tipos y ayudantes de pedidos para el navegador (lectura en tiempo real). */
import type { Timestamp } from 'firebase/firestore';
import type { EstadoPedido, LineaPedido, MetodoPago } from '../../functions/src/negocio/pedido';
import type { Coordenadas } from '@/lib/modelo';

export type { EstadoPedido, LineaPedido, MetodoPago };

export interface Pedido {
  id: string;
  numero: number;
  estado: EstadoPedido;
  clienteUid: string;
  demoSesion: string | null;
  cliente: { nombre: string; telefono: string };
  entrega: {
    modo: 'domicilio' | 'retiro';
    ubicacion?: Coordenadas;
    referencia?: string;
    distanciaKm: number | null;
  };
  pago: {
    metodo: MetodoPago;
    comprobante: string | null;
    estado: 'por_revisar' | 'al_recibir' | 'confirmado' | 'rechazado';
  };
  lineas: LineaPedido[];
  subtotal: number;
  ahorro: number;
  envio: number;
  total: number;
  llevaAlcohol: boolean;
  /** Se entregó solo lo que no es alcohol (no mostró la cédula). */
  entregaParcial?: 'sin_alcohol';
  repartidorUid: string | null;
  historial: { estado: EstadoPedido; en: Timestamp; nota?: string }[];
  creadoEn: Timestamp;
}

/** Los pasos que ve el cliente según cómo recibe el pedido. */
export function pasosDelPedido(modo: Pedido['entrega']['modo']): EstadoPedido[] {
  return modo === 'domicilio'
    ? ['pendiente', 'confirmado', 'preparando', 'en_camino', 'entregado']
    : ['pendiente', 'confirmado', 'preparando', 'listo_retiro', 'entregado'];
}
