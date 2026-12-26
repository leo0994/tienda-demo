/**
 * Carga los datos de ejemplo (src/datos/semilla.ts) en el emulador de
 * Firestore. Uso, con los emuladores corriendo en otra terminal:
 *
 *   npm run semilla
 *
 * Por seguridad SOLO funciona contra el emulador (CLAUDE.md, regla 6):
 * usa el proyecto `demo-tienda`, y Firebase trata todo proyecto que
 * empieza con `demo-` como local: nunca se conecta a uno real.
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { configTienda, inventario, productos, secciones } from '../src/datos/semilla';

process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';

const db = getFirestore(initializeApp({ projectId: 'demo-tienda' }));

async function cargar() {
  // Firestore permite hasta 500 escrituras por lote.
  const escrituras: [string, object][] = [
    ['config/tienda', configTienda],
    ...secciones.map((s): [string, object] => [`secciones/${s.id}`, s]),
    ...productos.map((p): [string, object] => [`productos/${p.id}`, p]),
    ...inventario.map(({ id, ...i }): [string, object] => [`inventario/${id}`, i]),
  ];
  for (let i = 0; i < escrituras.length; i += 500) {
    const lote = db.batch();
    for (const [ruta, datos] of escrituras.slice(i, i + 500)) lote.set(db.doc(ruta), datos);
    await lote.commit();
  }
  console.log(
    `✅ Cargados en ${process.env.FIRESTORE_EMULATOR_HOST}: ${secciones.length} secciones, ` +
      `${productos.length} productos y ${inventario.length} filas de inventario.`,
  );
}

cargar().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
