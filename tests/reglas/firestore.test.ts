/**
 * Pruebas de las reglas de Firestore. Necesitan el emulador:
 *   npm run test:reglas
 * (arranca el emulador, corre estas pruebas y lo apaga).
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-tienda',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(() => entorno.cleanup());

beforeEach(async () => {
  await entorno.clearFirestore();
  // Datos base, escritos sin pasar por las reglas.
  await entorno.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'config/tienda'), { nombre: 'Demo', modoDemo: true });
    await setDoc(doc(db, 'productos/activo'), { activo: true, nombre: { es: 'Sí' } });
    await setDoc(doc(db, 'productos/inactivo'), { activo: false, nombre: { es: 'No' } });
    await setDoc(doc(db, 'secciones/visible'), { visible: true });
    await setDoc(doc(db, 'inventario/principal__1'), { cantidad: 5 });
    await setDoc(doc(db, 'pedidos/p1'), { clienteUid: 'ana', repartidorUid: 'moto1' });
  });
});

const visitante = () => entorno.unauthenticatedContext().firestore();
const cliente = (uid = 'ana') => entorno.authenticatedContext(uid).firestore();
const admin = () => entorno.authenticatedContext('jefe', { rol: 'admin' }).firestore();
const adminDemo = () =>
  entorno.authenticatedContext('anon1', { rol: 'admin', demo: true }).firestore();
const repartidor = (uid = 'moto1') =>
  entorno.authenticatedContext(uid, { rol: 'repartidor' }).firestore();

describe('catálogo', () => {
  it('cualquiera lee productos activos, secciones visibles y la config', async () => {
    await assertSucceeds(getDoc(doc(visitante(), 'productos/activo')));
    await assertSucceeds(getDoc(doc(visitante(), 'secciones/visible')));
    await assertSucceeds(getDoc(doc(visitante(), 'config/tienda')));
  });

  it('solo el admin ve productos inactivos', async () => {
    await assertFails(getDoc(doc(cliente(), 'productos/inactivo')));
    await assertSucceeds(getDoc(doc(admin(), 'productos/inactivo')));
  });

  it('un cliente no puede cambiar precios', async () => {
    await assertFails(updateDoc(doc(cliente(), 'productos/activo'), { activo: false }));
  });

  it('el admin real edita productos; el de la demo no', async () => {
    await assertSucceeds(updateDoc(doc(admin(), 'productos/activo'), { destacado: true }));
    await assertFails(updateDoc(doc(adminDemo(), 'productos/activo'), { destacado: true }));
  });

  it('nadie cambia la configuración en modo demo', async () => {
    await assertFails(updateDoc(doc(admin(), 'config/tienda'), { nombre: 'Otro' }));
  });
});

describe('inventario', () => {
  it('solo lo lee el admin y nadie lo escribe desde el navegador', async () => {
    await assertFails(getDoc(doc(cliente(), 'inventario/principal__1')));
    await assertSucceeds(getDoc(doc(admin(), 'inventario/principal__1')));
    await assertFails(updateDoc(doc(admin(), 'inventario/principal__1'), { cantidad: 99 }));
  });
});

describe('pedidos', () => {
  it('cada cliente ve solo los suyos', async () => {
    await assertSucceeds(getDoc(doc(cliente('ana'), 'pedidos/p1')));
    await assertFails(getDoc(doc(cliente('beto'), 'pedidos/p1')));
  });

  it('el repartidor ve solo los que tiene asignados', async () => {
    await assertSucceeds(getDoc(doc(repartidor('moto1'), 'pedidos/p1')));
    await assertFails(getDoc(doc(repartidor('moto2'), 'pedidos/p1')));
  });

  it('nadie crea pedidos desde el navegador (solo Functions)', async () => {
    await assertFails(setDoc(doc(cliente(), 'pedidos/nuevo'), { clienteUid: 'ana', total: 1 }));
  });
});

describe('pedidos en la demo', () => {
  beforeEach(async () => {
    await entorno.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'pedidos/demoA'), { clienteUid: 'anonA', demoSesion: 'anonA' });
      await setDoc(doc(db, 'pedidos/demoB'), { clienteUid: 'anonB', demoSesion: 'anonB' });
    });
  });
  const visitanteDemo = (uid: string) =>
    entorno.authenticatedContext(uid, { demo: true }).firestore();

  it('cada visitante ve solo los pedidos de su burbuja', async () => {
    await assertSucceeds(getDoc(doc(visitanteDemo('anonA'), 'pedidos/demoA')));
    await assertFails(getDoc(doc(visitanteDemo('anonA'), 'pedidos/demoB')));
  });

  it('las notas internas las ve el equipo, no el cliente', async () => {
    await entorno.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'pedidos/p1/notas/n1'), { texto: 'Llamar antes' });
    });
    await assertSucceeds(getDoc(doc(admin(), 'pedidos/p1/notas/n1')));
    await assertFails(getDoc(doc(cliente('ana'), 'pedidos/p1/notas/n1')));
  });

  it('un admin de la demo no ve pedidos reales', async () => {
    await assertFails(getDoc(doc(adminDemo(), 'pedidos/p1')));
  });
});

describe('usuarios', () => {
  it('cada quien edita sus datos pero no su rol', async () => {
    await assertSucceeds(setDoc(doc(cliente('ana'), 'usuarios/ana'), { nombre: 'Ana' }));
    await assertFails(setDoc(doc(cliente('ana'), 'usuarios/ana'), { rol: 'admin' }));
    await assertFails(setDoc(doc(cliente('ana'), 'usuarios/beto'), { nombre: 'X' }));
  });
});

describe('temas de temporada', () => {
  it('cualquiera lee los textos; solo el admin real los cambia', async () => {
    const textos = { titulo: { es: 'Hola', en: 'Hi' } };
    await assertSucceeds(getDoc(doc(visitante(), 'temporadas/navidad')));
    await assertSucceeds(setDoc(doc(admin(), 'temporadas/navidad'), textos));
    await assertFails(setDoc(doc(adminDemo(), 'temporadas/navidad'), textos));
    await assertFails(setDoc(doc(cliente(), 'temporadas/navidad'), textos));
  });
});

describe('burbuja de la demo', () => {
  it('cada visitante de la demo usa solo su burbuja', async () => {
    const db = adminDemo();
    await assertSucceeds(setDoc(doc(db, 'demoSesiones/anon1/productos/activo'), { a: 1 }));
    await assertFails(setDoc(doc(db, 'demoSesiones/otro/productos/activo'), { a: 1 }));
    await assertFails(setDoc(doc(cliente('anon1'), 'demoSesiones/anon1/x/y'), { a: 1 }));
  });
});
