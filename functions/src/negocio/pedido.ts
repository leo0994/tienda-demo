/**
 * Reglas de negocio de un pedido, sin Firebase: entra la configuración,
 * los productos y el inventario; sale el pedido calculado o un error.
 * Así se puede probar sin emuladores (tests/pedido.test.ts) y las
 * Functions solo leen los datos y guardan el resultado.
 */
import {
  idInventario,
  precioFinal,
  type ConfigTienda,
  type Coordenadas,
  type Inventario,
  type Producto,
} from '@/lib/modelo';
import type { TextoBilingue } from '@/i18n/utils';

export type MetodoPago = 'sinpe' | 'datafono' | 'tienda';
export type ModoEntrega = 'domicilio' | 'retiro';

export type EstadoPedido =
  | 'pendiente'
  | 'confirmado'
  | 'preparando'
  | 'en_camino'
  | 'listo_retiro'
  | 'entregado'
  | 'no_entregado'
  | 'cancelado';

export interface EntradaPedido {
  lineas: { productoId: string; codigoBarras: string; cantidad: number }[];
  entrega: { modo: ModoEntrega; ubicacion?: Coordenadas; referencia?: string };
  cliente: { nombre: string; telefono: string };
  pago: { metodo: MetodoPago; comprobante?: string };
  idioma?: 'es' | 'en';
}

export interface LineaPedido {
  productoId: string;
  codigoBarras: string;
  nombre: TextoBilingue;
  presentacion: TextoBilingue;
  cantidad: number;
  precioUnitario: number;
  precioRegular: number;
  esAlcohol: boolean;
}

export interface PedidoCalculado {
  lineas: LineaPedido[];
  subtotal: number;
  ahorro: number;
  envio: number;
  total: number;
  distanciaKm: number | null;
  llevaAlcohol: boolean;
}

/** Códigos de error que el navegador traduce (i18n: error.<codigo>). */
export type CodigoError =
  | 'carrito_vacio'
  | 'producto_no_existe'
  | 'agotado'
  | 'sin_stock_suficiente'
  | 'fuera_de_cobertura'
  | 'compra_minima'
  | 'entregas_pausadas'
  | 'sin_ubicacion'
  | 'pago_invalido'
  | 'datos_cliente'
  | 'alcohol_no_permitido';

export class ErrorPedido extends Error {
  constructor(
    readonly codigo: CodigoError,
    readonly detalle: Record<string, string | number> = {},
  ) {
    super(codigo);
  }
}

/**
 * Distancia en línea recta (fórmula del haversine), en km.
 * PENDIENTE: el alcance pide distancia real de manejo; se multiplica por
 * un factor de calles mientras no haya un servicio de rutas (ADR-0005).
 */
export function distanciaKm(a: Coordenadas, b: Coordenadas): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Las calles no van en línea recta: aproximación hasta tener rutas reales. */
export const FACTOR_CALLES = 1.3;

/** Redondea a múltiplos de ₡50, como se cobra en la práctica. */
export function redondear50(monto: number): number {
  return Math.round(monto / 50) * 50;
}

export function calcularEnvio(
  config: Pick<ConfigTienda, 'entregas' | 'ubicacion'>,
  destino: Coordenadas,
  subtotal: number,
): { envio: number; distanciaKm: number } {
  const km = distanciaKm(config.ubicacion, destino) * FACTOR_CALLES;
  const { tarifaBase, precioPorKm, radioMaximoKm, envioGratisDesde } = config.entregas;
  if (km > radioMaximoKm) {
    throw new ErrorPedido('fuera_de_cobertura', {
      km: Math.round(km * 10) / 10,
      maximo: radioMaximoKm,
    });
  }
  const gratis = envioGratisDesde !== null && subtotal >= envioGratisDesde;
  return {
    envio: gratis ? 0 : redondear50(tarifaBase + precioPorKm * km),
    distanciaKm: Math.round(km * 10) / 10,
  };
}

export function calcularPedido(
  config: ConfigTienda,
  productos: Map<string, Producto>,
  inventario: Map<string, Pick<Inventario, 'cantidad'>>,
  entrada: EntradaPedido,
): PedidoCalculado {
  if (entrada.lineas.length === 0) throw new ErrorPedido('carrito_vacio');

  // Juntar líneas repetidas del mismo código
  const cantidades = new Map<string, { productoId: string; cantidad: number }>();
  for (const l of entrada.lineas) {
    const cantidad = Math.floor(l.cantidad);
    if (!(cantidad > 0)) continue;
    const previa = cantidades.get(l.codigoBarras);
    cantidades.set(l.codigoBarras, {
      productoId: l.productoId,
      cantidad: (previa?.cantidad ?? 0) + cantidad,
    });
  }
  if (cantidades.size === 0) throw new ErrorPedido('carrito_vacio');

  const lineas: LineaPedido[] = [];
  for (const [codigoBarras, { productoId, cantidad }] of cantidades) {
    const producto = productos.get(productoId);
    const pres = producto?.presentaciones.find((p) => p.codigoBarras === codigoBarras);
    if (!producto || !producto.activo || !pres) {
      throw new ErrorPedido('producto_no_existe', { codigoBarras });
    }
    const nombre = producto.nombre.es;
    if (!pres.disponible) throw new ErrorPedido('agotado', { producto: nombre });
    if (producto.esAlcohol && !config.vendeAlcohol) {
      throw new ErrorPedido('alcohol_no_permitido', { producto: nombre });
    }
    const stock =
      inventario.get(idInventario(config.sucursalPrincipal, codigoBarras))?.cantidad ?? 0;
    if (stock < cantidad) {
      throw new ErrorPedido(stock === 0 ? 'agotado' : 'sin_stock_suficiente', {
        producto: nombre,
        disponibles: stock,
      });
    }
    lineas.push({
      productoId,
      codigoBarras,
      nombre: producto.nombre,
      presentacion: pres.nombre,
      cantidad,
      precioUnitario: precioFinal(pres),
      precioRegular: pres.precio,
      esAlcohol: producto.esAlcohol,
    });
  }

  const subtotal = lineas.reduce((s, l) => s + l.precioUnitario * l.cantidad, 0);
  const ahorro = lineas.reduce((s, l) => s + (l.precioRegular - l.precioUnitario) * l.cantidad, 0);

  let envio = 0;
  let km: number | null = null;
  if (entrada.entrega.modo === 'domicilio') {
    if (config.entregas.pausadas) throw new ErrorPedido('entregas_pausadas');
    if (!entrada.entrega.ubicacion) throw new ErrorPedido('sin_ubicacion');
    if (subtotal < config.entregas.compraMinima) {
      throw new ErrorPedido('compra_minima', { minimo: config.entregas.compraMinima });
    }
    ({ envio, distanciaKm: km } = calcularEnvio(config, entrada.entrega.ubicacion, subtotal));
  }

  return {
    lineas,
    subtotal,
    ahorro,
    envio,
    total: subtotal + envio,
    distanciaKm: km,
    llevaAlcohol: lineas.some((l) => l.esAlcohol),
  };
}

/** Valida lo que manda el navegador antes de calcular. */
export function validarEntrada(datos: unknown): EntradaPedido {
  const e = datos as Partial<EntradaPedido> | null;
  if (!e || !Array.isArray(e.lineas)) throw new ErrorPedido('carrito_vacio');
  if (e.lineas.length > 100) throw new ErrorPedido('carrito_vacio');
  const nombre = String(e.cliente?.nombre ?? '').trim();
  const telefono = String(e.cliente?.telefono ?? '').replace(/[^\d+]/g, '');
  if (nombre.length < 2 || nombre.length > 80 || telefono.length < 8 || telefono.length > 15) {
    throw new ErrorPedido('datos_cliente');
  }
  const modo = e.entrega?.modo === 'retiro' ? 'retiro' : 'domicilio';
  const metodo = e.pago?.metodo;
  const metodosValidos: MetodoPago[] =
    modo === 'retiro' ? ['sinpe', 'tienda'] : ['sinpe', 'datafono'];
  if (!metodo || !metodosValidos.includes(metodo)) throw new ErrorPedido('pago_invalido');
  if (metodo === 'sinpe' && !e.pago?.comprobante) throw new ErrorPedido('pago_invalido');
  const u = e.entrega?.ubicacion;
  const ubicacion =
    u &&
    Number.isFinite(u.lat) &&
    Number.isFinite(u.lng) &&
    Math.abs(u.lat) <= 90 &&
    Math.abs(u.lng) <= 180
      ? { lat: Number(u.lat), lng: Number(u.lng) }
      : undefined;
  return {
    lineas: e.lineas.map((l) => ({
      productoId: String(l.productoId),
      codigoBarras: String(l.codigoBarras),
      cantidad: Number(l.cantidad),
    })),
    entrega: {
      modo,
      ...(ubicacion ? { ubicacion } : {}),
      referencia: String(e.entrega?.referencia ?? '').slice(0, 200),
    },
    cliente: { nombre, telefono },
    pago: {
      metodo,
      ...(e.pago?.comprobante ? { comprobante: String(e.pago.comprobante).slice(0, 300) } : {}),
    },
    idioma: e.idioma === 'en' ? 'en' : 'es',
  };
}
