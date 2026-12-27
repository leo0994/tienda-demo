/**
 * Modelo de datos de Firestore (ver ADR-0007).
 *
 * Colecciones:
 *   config/tienda              ConfigTienda (un solo documento)
 *   secciones/{seccionId}      Seccion
 *   productos/{productoId}     Producto, con sus presentaciones adentro
 *   inventario/{sucursal__cb}  Inventario: stock por sucursal y código de barras
 *
 * Los precios son enteros en colones (sin decimales): ₡1 250 → 1250.
 */
import type { TextoBilingue } from '@/i18n/utils';

export type Colones = number;

export interface ConfigTienda {
  nombre: string;
  tipo: TextoBilingue;
  colorMarca: string;
  whatsapp: string;
  sinpe: { numero: string; titular: string };
  direccion: TextoBilingue;
  horario: TextoBilingue;
  /** Módulos y banderas */
  modoDemo: boolean;
  vendeAlcohol: boolean;
  /** En la demo, los pedidos se asignan solos a una moto (ADR-0004). */
  asignacionAutomatica: boolean;
  entregas: {
    tarifaBase: Colones;
    precioPorKm: Colones;
    radioMaximoKm: number;
    compraMinima: Colones;
    envioGratisDesde: Colones | null;
    pausadas: boolean;
    /**
     * Qué hace el repartidor si el pedido trae licor y el cliente no
     * muestra la cédula (wireframe RepartidorNoEntregado).
     * PENDIENTE: lo define cada comercio; por defecto, preguntar.
     */
    sinCedula?: 'preguntar' | 'sinAlcohol' | 'devolver';
  };
  sucursalPrincipal: string;
  /** Punto de salida de las motos, para calcular el envío. */
  ubicacion: Coordenadas;
}

export interface Coordenadas {
  lat: number;
  lng: number;
}

export interface Seccion {
  id: string;
  nombre: TextoBilingue;
  orden: number;
  visible: boolean;
  /** Si aparece en "Comprá por sección" del inicio. */
  enInicio: boolean;
  descripcion?: TextoBilingue;
  /** Pide confirmar la mayoría de edad (licores, cervezas, vinos). */
  requiereEdad?: boolean;
}

export interface Presentacion {
  /** Código de barras EAN-13. Una presentación = un código (CLAUDE.md, regla 4). */
  codigoBarras: string;
  nombre: TextoBilingue;
  precio: Colones;
  precioOferta: Colones | null;
  /** Lo mantienen las Functions según el inventario; el cliente no ve el stock. */
  disponible: boolean;
}

export interface Producto {
  id: string;
  nombre: TextoBilingue;
  descripcion: TextoBilingue;
  marca: string;
  seccionIds: string[];
  presentaciones: Presentacion[];
  esAlcohol: boolean;
  destacado: boolean;
  activo: boolean;
  /** URL de Cloudinary; null mientras no haya foto (se muestra una ilustración). */
  imagen: string | null;
  /** Orden de "Últimos agregados" (ISO 8601). */
  creadoEn: string;
}

export interface Inventario {
  sucursalId: string;
  productoId: string;
  codigoBarras: string;
  cantidad: number;
  /** Debajo de este número, el panel avisa "stock bajo". */
  minimo: number;
}

/** Id del documento de inventario: una fila por sucursal y código. */
export function idInventario(sucursalId: string, codigoBarras: string): string {
  return `${sucursalId}__${codigoBarras}`;
}

/** Precio que paga el cliente: la oferta si existe. */
export function precioFinal(p: Presentacion): Colones {
  return p.precioOferta ?? p.precio;
}

/** Rango para la tarjeta: "Desde ₡X – ₡Y" (alcance.md, Catálogo). */
export function rangoDePrecio(producto: Producto): { min: Colones; max: Colones } {
  const precios = producto.presentaciones.map(precioFinal);
  return { min: Math.min(...precios), max: Math.max(...precios) };
}

/** Formato de colones de Costa Rica: 1250 → "₡1 250". */
export function formatoColones(monto: Colones, idioma: 'es' | 'en' = 'es'): string {
  const numero = new Intl.NumberFormat(idioma === 'es' ? 'es-CR' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(monto);
  return `₡${numero}`;
}

/**
 * Dígito verificador de un EAN-13: los 12 primeros dígitos se multiplican
 * por 1 y 3 alternadamente; el verificador completa la suma a un múltiplo de 10.
 */
export function digitoVerificadorEan13(doce: string): number {
  const suma = [...doce].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (suma % 10)) % 10;
}

export function esEan13Valido(codigo: string): boolean {
  return (
    /^\d{13}$/.test(codigo) && digitoVerificadorEan13(codigo.slice(0, 12)) === Number(codigo.at(-1))
  );
}
