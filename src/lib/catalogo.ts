/**
 * Acceso al catálogo.
 *
 * PENDIENTE: por ahora las páginas se generan con los datos de ejemplo
 * (src/datos/semilla.ts) al momento del build. Cuando Firestore de
 * producción tenga los datos, estas funciones los leerán de ahí
 * (las reglas permiten leer el catálogo sin sesión) y el resto del
 * código no cambia: por eso todo pasa por este archivo.
 */
import { configTienda, productos, secciones } from '@/datos/semilla';
import type { ConfigTienda, Producto, Seccion } from '@/lib/modelo';

export function obtenerConfig(): ConfigTienda {
  return configTienda;
}

export function obtenerSecciones(): Seccion[] {
  return secciones.filter((s) => s.visible).sort((a, b) => a.orden - b.orden);
}

export function obtenerProductos(): Producto[] {
  return productos.filter((p) => p.activo);
}

export function productosDeSeccion(seccionId: string): Producto[] {
  return obtenerProductos().filter((p) => p.seccionIds.includes(seccionId));
}

export function destacados(limite = 8): Producto[] {
  return obtenerProductos()
    .filter((p) => p.destacado)
    .slice(0, limite);
}

export function ultimosAgregados(limite = 8): Producto[] {
  return [...obtenerProductos()]
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
    .slice(0, limite);
}

/**
 * "Combina con": productos de las mismas secciones, primero los
 * destacados. PENDIENTE: que el admin pueda elegirlos a mano.
 */
export function combinaCon(producto: Producto, limite = 4): Producto[] {
  return obtenerProductos()
    .filter(
      (p) => p.id !== producto.id && p.seccionIds.some((s) => producto.seccionIds.includes(s)),
    )
    .sort((a, b) => Number(b.destacado) - Number(a.destacado))
    .slice(0, limite);
}
