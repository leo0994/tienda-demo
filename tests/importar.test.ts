import { describe, expect, it } from 'vitest';
import { productos, secciones } from '../src/datos/semilla';
import {
  aFilas,
  exportarCatalogo,
  exportarErrores,
  idDesdeNombre,
  leerCsv,
  previsualizar,
} from '../src/lib/importar';
import { esEan13Valido } from '../src/lib/modelo';

const ids = secciones.map((s) => s.id);
const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;
const enc =
  'codigo;nombre;nombre_en;marca;secciones;presentacion;presentacion_en;precio;oferta;disponible';

describe('leer CSV', () => {
  it('respeta comillas, punto y coma, comas y BOM', () => {
    const t = leerCsv('\uFEFFa;b\n"x; ""y""";2\n\n');
    expect(t).toEqual([
      ['a', 'b'],
      ['x; "y"', '2'],
    ]);
    expect(leerCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

describe('vista previa de importación', () => {
  it('actualiza por código de barras y crea productos nuevos agrupados', () => {
    const csv = [
      enc,
      `${ron.presentaciones[0]!.codigoBarras};;;;;;;13000;;si`,
      ';Ron Prueba;Test Rum;Prueba;licores;750 ml;750 ml;9000;;si',
      ';Ron Prueba;Test Rum;Prueba;licores;1 L;1 L;12000;10000;si',
    ].join('\n');
    const v = previsualizar(aFilas(leerCsv(csv)), productos, ids, () => '2009000000016');
    expect(v.errores).toHaveLength(0);
    expect(v.actualizados).toHaveLength(1);
    expect(v.actualizados[0]!.presentaciones[0]!.precio).toBe(13000);
    expect(v.nuevos).toHaveLength(1);
    expect(v.nuevos[0]!.presentaciones).toHaveLength(2);
    expect(v.nuevos[0]!.esAlcohol).toBe(true);
  });

  it('marca las filas con errores y no las guarda', () => {
    const csv = [
      enc,
      ';Sin precio;;M;licores;u;;abc;;si',
      ';Oferta mala;;M;licores;u;;1000;1000;si',
      ';Sección rara;;M;juguetes;u;;1000;;si',
      '1234567890123;Código malo;;M;licores;u;;1000;;si',
    ].join('\n');
    const v = previsualizar(aFilas(leerCsv(csv)), productos, ids);
    expect(v.errores.map((e) => e.errores[0])).toEqual([
      'precio_invalido',
      'oferta_invalida',
      'seccion_desconocida',
      'codigo_invalido',
    ]);
    expect(v.nuevos).toHaveLength(0);
    expect(exportarErrores(v.errores)).toContain('precio_invalido');
  });

  it('no cuenta como actualizado lo que no cambió', () => {
    const v = previsualizar(aFilas(leerCsv(exportarCatalogo(productos))), productos, ids);
    expect(v.actualizados).toHaveLength(0);
    expect(v.errores).toHaveLength(0);
  });

  it('genera códigos internos válidos y ids sin repetir', () => {
    const v = previsualizar(
      aFilas(leerCsv(`${enc}\n;Hielo Nuevo;;X;abarrotes;2 kg;;900;;si`)),
      productos,
      ids,
    );
    expect(esEan13Valido(v.nuevos[0]!.presentaciones[0]!.codigoBarras)).toBe(true);
    expect(idDesdeNombre('Ron Tucán Añejo 7 años', ['ron-tucan-anejo-7-anos'])).toBe(
      'ron-tucan-anejo-7-anos-2',
    );
  });
});
