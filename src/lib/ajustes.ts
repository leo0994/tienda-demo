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

export type ErrorProducto = ErrorEdicion | 'nombre_vacio' | 'sin_seccion' | 'sin_presentacion';

/**
 * Revisa el formulario completo de producto (wireframe AdminProductoForm).
 * Se pueden cambiar textos, marca, secciones y presentaciones; el id y
 * los códigos de barras de las presentaciones que ya existen no cambian.
 * Las presentaciones nuevas traen su propio código (ver codigoInterno).
 */
export function validarProductoCompleto(
  base: Producto,
  editado: Producto,
  seccionesValidas: string[],
): { ok: true; producto: Producto } | { ok: false; error: ErrorProducto; codigoBarras?: string } {
  const nombre = { es: editado.nombre.es.trim(), en: editado.nombre.en?.trim() ?? '' };
  if (!nombre.es) return { ok: false, error: 'nombre_vacio' };
  const seccionIds = editado.seccionIds.filter((s) => seccionesValidas.includes(s));
  if (seccionIds.length === 0) return { ok: false, error: 'sin_seccion' };
  if (editado.presentaciones.length === 0) return { ok: false, error: 'sin_presentacion' };

  const precios = validarEdicion({ ...base, presentaciones: editado.presentaciones }, editado);
  if (!precios.ok) return precios;

  return {
    ok: true,
    producto: {
      ...precios.producto,
      id: base.id,
      creadoEn: base.creadoEn,
      imagen: base.imagen,
      nombre,
      marca: editado.marca.trim() || base.marca,
      descripcion: {
        es: editado.descripcion.es.trim(),
        en: editado.descripcion.en?.trim() ?? '',
      },
      seccionIds,
      esAlcohol: Boolean(editado.esAlcohol),
      presentaciones: precios.producto.presentaciones.map((p) => ({
        ...p,
        nombre: { es: p.nombre.es.trim() || '—', en: p.nombre.en?.trim() ?? '' },
      })),
    },
  };
}

/**
 * Código para una presentación nueva: EAN-13 con prefijo 200 (uso
 * interno de GS1), así nunca choca con un producto real.
 */
export function codigoInterno(aleatorio: () => number = Math.random): string {
  const doce = '2009' + String(Math.floor(aleatorio() * 1e8)).padStart(8, '0');
  const suma = [...doce].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return doce + ((10 - (suma % 10)) % 10);
}
