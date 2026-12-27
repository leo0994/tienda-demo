/**
 * Carrito del cliente, guardado en el navegador (localStorage).
 *
 * Usa signals de Preact: cada isla que lee `lineas` se vuelve a pintar
 * sola cuando cambia. Y con el evento `storage`, si agregás algo en otra
 * pestaña, esta también se entera.
 *
 * Solo guarda códigos y cantidades: los precios siempre se recalculan
 * (en el navegador para mostrar, y en el servidor al crear el pedido).
 */
import { computed, effect, signal } from '@preact/signals';

export interface LineaCarrito {
  productoId: string;
  codigoBarras: string;
  cantidad: number;
}

export type ModoEntrega = 'domicilio' | 'retiro';

const CLAVE = 'carrito';
const MAXIMO_POR_LINEA = 99;

function leer(): { lineas: LineaCarrito[]; modo: ModoEntrega } {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
    return {
      lineas: Array.isArray(datos.lineas) ? datos.lineas : [],
      modo: datos.modo === 'retiro' ? 'retiro' : 'domicilio',
    };
  } catch {
    return { lineas: [], modo: 'domicilio' };
  }
}

const enNavegador = typeof window !== 'undefined';
const inicial = enNavegador ? leer() : { lineas: [], modo: 'domicilio' as const };

export const lineas = signal<LineaCarrito[]>(inicial.lineas);
export const modoEntrega = signal<ModoEntrega>(inicial.modo);
export const totalUnidades = computed(() => lineas.value.reduce((n, l) => n + l.cantidad, 0));

if (enNavegador) {
  effect(() => {
    localStorage.setItem(CLAVE, JSON.stringify({ lineas: lineas.value, modo: modoEntrega.value }));
  });
  window.addEventListener('storage', (evento) => {
    if (evento.key !== CLAVE) return;
    const datos = leer();
    lineas.value = datos.lineas;
    modoEntrega.value = datos.modo;
  });
}

export function agregar(productoId: string, codigoBarras: string, cantidad = 1): void {
  const existe = lineas.value.find((l) => l.codigoBarras === codigoBarras);
  lineas.value = existe
    ? lineas.value.map((l) =>
        l === existe ? { ...l, cantidad: Math.min(l.cantidad + cantidad, MAXIMO_POR_LINEA) } : l,
      )
    : [
        ...lineas.value,
        { productoId, codigoBarras, cantidad: Math.min(cantidad, MAXIMO_POR_LINEA) },
      ];
}

export function cambiarCantidad(codigoBarras: string, cantidad: number): void {
  lineas.value =
    cantidad <= 0
      ? lineas.value.filter((l) => l.codigoBarras !== codigoBarras)
      : lineas.value.map((l) =>
          l.codigoBarras === codigoBarras
            ? { ...l, cantidad: Math.min(cantidad, MAXIMO_POR_LINEA) }
            : l,
        );
}

export function vaciar(): void {
  lineas.value = [];
}

/**
 * "Volver a pedir": agrega al carrito lo que sigue disponible de un
 * pedido anterior, con los precios de hoy (el carrito solo guarda
 * códigos). Devuelve cuántos productos ya no se pueden pedir.
 */
export function volverAPedir(
  anteriores: { productoId: string; codigoBarras: string; cantidad: number }[],
  disponible: (productoId: string, codigoBarras: string) => boolean,
): { agregados: number; faltantes: number } {
  let agregados = 0;
  let faltantes = 0;
  for (const l of anteriores) {
    if (disponible(l.productoId, l.codigoBarras)) {
      agregar(l.productoId, l.codigoBarras, l.cantidad);
      agregados += 1;
    } else {
      faltantes += 1;
    }
  }
  return { agregados, faltantes };
}
