/**
 * Importar y exportar productos en CSV (wireframe AdminProductos).
 * Puro, sin Firebase: lee el texto, compara con el catálogo y devuelve
 * qué se crea, qué se actualiza y qué filas tienen errores. Nada se
 * guarda aquí; el panel guarda solo al confirmar.
 *
 * Una fila = una presentación. Las filas nuevas con el mismo nombre y
 * marca forman un solo producto con varias presentaciones.
 */
import { codigoInterno } from '@/lib/ajustes';
import { esEan13Valido, type Presentacion, type Producto } from '@/lib/modelo';

export const COLUMNAS = [
  'codigo',
  'nombre',
  'nombre_en',
  'marca',
  'secciones',
  'presentacion',
  'presentacion_en',
  'precio',
  'oferta',
  'disponible',
] as const;
type Columna = (typeof COLUMNAS)[number];
export type Fila = Record<Columna, string>;

export type ErrorFila =
  | 'nombre_vacio'
  | 'precio_invalido'
  | 'oferta_invalida'
  | 'seccion_desconocida'
  | 'codigo_invalido'
  | 'codigo_repetido';

export interface FilaConError {
  numero: number; // número de fila en el archivo (1 = encabezado)
  fila: Fila;
  errores: ErrorFila[];
}

export interface Vista {
  nuevos: Producto[];
  actualizados: Producto[];
  errores: FilaConError[];
}

/** Separa un CSV respetando comillas. Acepta ; o , como separador. */
export function leerCsv(texto: string): string[][] {
  const limpio = texto.replace(/^\uFEFF/, '');
  const primera = limpio.split(/\r?\n/, 1)[0] ?? '';
  const sep = (primera.match(/;/g)?.length ?? 0) >= (primera.match(/,/g)?.length ?? 0) ? ';' : ',';
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = '';
  let entreComillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i]!;
    if (entreComillas) {
      if (c === '"' && limpio[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') {
        entreComillas = false;
      } else {
        celda += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === sep) {
      fila.push(celda);
      celda = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpio[i + 1] === '\n') i++;
      fila.push(celda);
      if (fila.some((x) => x.trim() !== '')) filas.push(fila);
      fila = [];
      celda = '';
    } else {
      celda += c;
    }
  }
  fila.push(celda);
  if (fila.some((x) => x.trim() !== '')) filas.push(fila);
  return filas;
}

/** Convierte las filas del CSV en objetos según el encabezado. */
export function aFilas(tabla: string[][]): Fila[] {
  const [encabezado, ...resto] = tabla;
  if (!encabezado) return [];
  const indices = COLUMNAS.map((c) => encabezado.findIndex((h) => h.trim().toLowerCase() === c));
  return resto.map(
    (celdas) =>
      Object.fromEntries(COLUMNAS.map((c, i) => [c, (celdas[indices[i]!] ?? '').trim()])) as Fila,
  );
}

const entero = (v: string) =>
  v === '' ? null : Number(v.replace(/[₡\s.]/g, '').replace(',', '.'));

/** Compara el archivo con el catálogo y arma la vista previa. */
export function previsualizar(
  filas: Fila[],
  catalogo: Producto[],
  seccionesValidas: string[],
  generarCodigo: () => string = codigoInterno,
): Vista {
  const porCodigo = new Map(
    catalogo.flatMap((p) => p.presentaciones.map((x) => [x.codigoBarras, p] as const)),
  );
  const actualizados = new Map<string, Producto>();
  const nuevos = new Map<string, Producto>();
  const errores: FilaConError[] = [];
  const vistos = new Set<string>();

  filas.forEach((fila, i) => {
    const numero = i + 2;
    const problemas: ErrorFila[] = [];
    const precio = entero(fila.precio);
    const oferta = entero(fila.oferta);
    if (precio === null || !Number.isInteger(precio) || precio <= 0)
      problemas.push('precio_invalido');
    if (
      oferta !== null &&
      (!Number.isInteger(oferta) || oferta <= 0 || (precio !== null && oferta >= precio))
    ) {
      problemas.push('oferta_invalida');
    }
    if (fila.codigo && !esEan13Valido(fila.codigo)) problemas.push('codigo_invalido');
    if (fila.codigo && vistos.has(fila.codigo)) problemas.push('codigo_repetido');
    if (fila.codigo) vistos.add(fila.codigo);

    const existente = fila.codigo ? porCodigo.get(fila.codigo) : undefined;
    const secciones = fila.secciones
      .split('|')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!existente) {
      if (!fila.nombre) problemas.push('nombre_vacio');
      if (secciones.length === 0 || secciones.some((s) => !seccionesValidas.includes(s))) {
        problemas.push('seccion_desconocida');
      }
    }
    if (problemas.length) {
      errores.push({ numero, fila, errores: problemas });
      return;
    }

    const disponible = !/^(no|0|false|agotado)$/i.test(fila.disponible);
    if (existente) {
      const actual = actualizados.get(existente.id) ?? existente;
      actualizados.set(existente.id, {
        ...actual,
        presentaciones: actual.presentaciones.map((x) =>
          x.codigoBarras === fila.codigo
            ? { ...x, precio: precio!, precioOferta: oferta, disponible }
            : x,
        ),
      });
      return;
    }

    const presentacion: Presentacion = {
      codigoBarras: fila.codigo || generarCodigo(),
      nombre: {
        es: fila.presentacion || 'Unidad',
        en: fila.presentacion_en || fila.presentacion || 'Each',
      },
      precio: precio!,
      precioOferta: oferta,
      disponible,
    };
    const clave = `${fila.nombre.toLowerCase()}|${fila.marca.toLowerCase()}`;
    const previo = nuevos.get(clave);
    if (previo) {
      previo.presentaciones.push(presentacion);
      return;
    }
    nuevos.set(clave, {
      id: idDesdeNombre(
        fila.nombre,
        catalogo.map((p) => p.id).concat([...nuevos.values()].map((p) => p.id)),
      ),
      nombre: { es: fila.nombre, en: fila.nombre_en || fila.nombre },
      descripcion: { es: '', en: '' },
      marca: fila.marca,
      seccionIds: secciones,
      presentaciones: [presentacion],
      esAlcohol: secciones.some((s) => ['licores', 'cervezas', 'vinos'].includes(s)),
      destacado: false,
      activo: true,
      imagen: null,
      creadoEn: new Date().toISOString(),
    });
  });

  // Solo cuentan como actualizados los que cambiaron de verdad
  const cambiados = [...actualizados.values()].filter((p) => {
    const original = catalogo.find((x) => x.id === p.id)!;
    return JSON.stringify(original.presentaciones) !== JSON.stringify(p.presentaciones);
  });
  return { nuevos: [...nuevos.values()], actualizados: cambiados, errores };
}

/** "Ron Tucán Añejo" → "ron-tucan-anejo", sin repetir ids. */
export function idDesdeNombre(nombre: string, usados: string[]): string {
  const base =
    nombre
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'producto';
  let id = base;
  for (let n = 2; usados.includes(id); n++) id = `${base}-${n}`;
  return id;
}

const celda = (v: string) => (/[";\n,]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const aTexto = (filas: string[][]) =>
  '\uFEFF' + filas.map((f) => f.map(celda).join(';')).join('\r\n');

/** El catálogo como CSV: sirve de respaldo y de plantilla para importar. */
export function exportarCatalogo(productos: Producto[]): string {
  return aTexto([
    [...COLUMNAS],
    ...productos.flatMap((p) =>
      p.presentaciones.map((x) => [
        x.codigoBarras,
        p.nombre.es,
        p.nombre.en ?? '',
        p.marca,
        p.seccionIds.join('|'),
        x.nombre.es,
        x.nombre.en ?? '',
        String(x.precio),
        x.precioOferta === null ? '' : String(x.precioOferta),
        x.disponible ? 'si' : 'no',
      ]),
    ),
  ]);
}

/** Las filas con error, con una columna extra que explica qué corregir. */
export function exportarErrores(errores: FilaConError[]): string {
  return aTexto([
    [...COLUMNAS, 'errores'],
    ...errores.map((e) => [...COLUMNAS.map((c) => e.fila[c]), e.errores.join(', ')]),
  ]);
}
