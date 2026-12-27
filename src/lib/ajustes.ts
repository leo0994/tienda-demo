/**
 * Cambios del admin sobre el catálogo.
 *
 * En la demo (ADR-0004), el producto editado se guarda completo en la
 * burbuja del visitante, `demoSesiones/{uid}/productos/{id}`, y se mezcla
 * con el catálogo base solo para él. Esta parte es pura (sin Firebase)
 * para poder probarla; la lectura en vivo está en ajustesEnVivo.ts.
 */
import type { Producto } from '@/lib/modelo';

export type Ajustes = ReadonlyMap<string, Producto>;

/** El catálogo que ve el visitante: lo base, con sus cambios encima. */
export function aplicarAjustes(base: Producto[], ajustes: Ajustes): Producto[] {
  if (ajustes.size === 0) return base;
  return base.map((p) => ajustes.get(p.id) ?? p);
}

/** Un producto con los cambios del visitante, o el base si no hay. */
export function conAjustes(producto: Producto, ajustes: Ajustes): Producto {
  return ajustes.get(producto.id) ?? producto;
}

export type ErrorEdicion = 'precio_invalido' | 'oferta_invalida';

/**
 * Revisa un producto editado. Solo se pueden cambiar precios, ofertas,
 * disponibilidad, destacado y visible: el resto se copia del base, así
 * nadie cambia nombres o códigos de barras desde aquí.
 */
export function validarEdicion(
  base: Producto,
  editado: Producto,
): { ok: true; producto: Producto } | { ok: false; error: ErrorEdicion; codigoBarras?: string } {
  const presentaciones = [];
  for (const original of base.presentaciones) {
    const cambio = editado.presentaciones.find((p) => p.codigoBarras === original.codigoBarras);
    const precio = Number(cambio?.precio ?? original.precio);
    const oferta = cambio?.precioOferta == null ? null : Number(cambio.precioOferta);
    if (!Number.isInteger(precio) || precio <= 0 || precio > 10_000_000) {
      return { ok: false, error: 'precio_invalido', codigoBarras: original.codigoBarras };
    }
    if (oferta !== null && (!Number.isInteger(oferta) || oferta <= 0 || oferta >= precio)) {
      return { ok: false, error: 'oferta_invalida', codigoBarras: original.codigoBarras };
    }
    presentaciones.push({
      ...original,
      precio,
      precioOferta: oferta,
      disponible: Boolean(cambio?.disponible ?? original.disponible),
    });
  }
  return {
    ok: true,
    producto: {
      ...base,
      presentaciones,
      destacado: Boolean(editado.destacado),
      activo: Boolean(editado.activo),
    },
  };
}
