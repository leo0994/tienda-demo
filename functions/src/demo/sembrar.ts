/**
 * Carga los datos de ejemplo en Firestore (reinicio nocturno, ADR-0004).
 * Usa los mismos datos que `npm run semilla` en el emulador.
 */
import type { Firestore } from 'firebase-admin/firestore';
import { configTienda, inventario, productos, secciones } from '@/datos/semilla';

export async function sembrar(db: Firestore): Promise<number> {
  const escrituras: [string, object][] = [
    ['config/tienda', configTienda],
    ...secciones.map((s): [string, object] => [`secciones/${s.id}`, s]),
    ...productos.map((p): [string, object] => [`productos/${p.id}`, p]),
    ...inventario.map(({ id, ...i }): [string, object] => [`inventario/${id}`, i]),
  ];
  // Firestore permite hasta 500 escrituras por lote
  for (let i = 0; i < escrituras.length; i += 500) {
    const lote = db.batch();
    for (const [ruta, datos] of escrituras.slice(i, i + 500)) lote.set(db.doc(ruta), datos);
    await lote.commit();
  }
  return escrituras.length;
}

/** Borra en lotes todos los documentos que devuelve una consulta. */
export async function borrarConsulta(
  db: Firestore,
  consulta: FirebaseFirestore.Query,
): Promise<number> {
  let total = 0;
  for (;;) {
    const pagina = await consulta.limit(400).get();
    if (pagina.empty) return total;
    const lote = db.batch();
    pagina.docs.forEach((d) => lote.delete(d.ref));
    await lote.commit();
    total += pagina.size;
  }
}
