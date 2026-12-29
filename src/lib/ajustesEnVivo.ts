/**
 * Cambios del admin en tiempo real para la tienda (ADR-0004).
 *
 * Si el visitante ya entró a la demo, escucha su burbuja y expone los
 * productos editados en un signal: las tarjetas, la ficha y el carrito
 * se vuelven a pintar solas. Firebase se carga solo en ese caso, así la
 * tienda sigue liviana para quien no entró a la demo.
 */
import { signal } from '@preact/signals';
import { conAjustes, type Ajustes } from '@/lib/ajustes';
import type { TextosTemporada } from '@/datos/temporadas';
import type { Producto, Seccion } from '@/lib/modelo';

export const CLAVE_DEMO_ACTIVA = 'demoActiva';

export const ajustes = signal<Ajustes>(new Map());
/** Secciones editadas por el visitante en la demo. */
export const ajustesSecciones = signal<ReadonlyMap<string, Seccion>>(new Map());
/** Textos de los temas de temporada editados por el visitante en la demo. */
export const ajustesTemporadas = signal<ReadonlyMap<string, TextosTemporada>>(new Map());

/** El producto como lo ve este visitante. Leerlo en un componente lo suscribe. */
export function productoVisible(producto: Producto): Producto {
  return conAjustes(producto, ajustes.value);
}

/**
 * Si la demo corre en el navegador (ADR-0010), los cambios salen de ahí.
 * servidor.ts y Firebase se importan solo cuando hacen falta.
 */
async function burbujaLocal() {
  const servidor = await import('@/lib/servidor');
  if (!servidor.motorLocal() && !servidor.localVigente()) return null;
  return servidor.activarLocal();
}

let localConectado = false;
async function escucharLocal(): Promise<boolean> {
  const local = await burbujaLocal();
  if (!local) return false;
  if (!localConectado) {
    localConectado = true;
    local.escucharCambios((d) => {
      ajustes.value = new Map(Object.entries(d.productos));
      ajustesSecciones.value = new Map(Object.entries(d.secciones));
      ajustesTemporadas.value = new Map(Object.entries(d.temporadas));
    });
  }
  return true;
}

/** Guarda en la demo local; false si hay servidor y le toca a Firestore. */
async function guardadoLocal(
  ...cambio: Parameters<typeof import('@/lib/demoLocal').guardarCambio>
): Promise<boolean> {
  if (!(await escucharLocal())) return false;
  (await burbujaLocal())!.guardarCambio(...cambio);
  return true;
}

let iniciado = false;
export async function escucharBurbuja(): Promise<void> {
  if (await escucharLocal()) return;
  if (iniciado) return;
  iniciado = true;
  const [{ onAuthStateChanged }, { collection, onSnapshot }, { auth, db }] = await Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  let dejar: (() => void)[] = [];
  onAuthStateChanged(auth, (usuario) => {
    dejar.forEach((f) => f());
    dejar = [];
    if (!usuario) {
      ajustes.value = new Map();
      ajustesSecciones.value = new Map();
      ajustesTemporadas.value = new Map();
      return;
    }
    dejar.push(
      onSnapshot(
        collection(db, 'demoSesiones', usuario.uid, 'productos'),
        (foto) => {
          ajustes.value = new Map(foto.docs.map((d) => [d.id, d.data() as Producto]));
        },
        () => undefined,
      ),
      onSnapshot(
        collection(db, 'demoSesiones', usuario.uid, 'secciones'),
        (foto) => {
          ajustesSecciones.value = new Map(foto.docs.map((d) => [d.id, d.data() as Seccion]));
        },
        () => undefined,
      ),
      onSnapshot(
        collection(db, 'demoSesiones', usuario.uid, 'temporadas'),
        (foto) => {
          ajustesTemporadas.value = new Map(
            foto.docs.map((d) => [d.id, d.data() as TextosTemporada]),
          );
        },
        () => undefined,
      ),
    );
  });
}

if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem(CLAVE_DEMO_ACTIVA) === 'si') void escucharBurbuja();
  } catch {
    // sin almacenamiento: sin ajustes
  }
}

/**
 * Guarda un producto editado. En la demo va a la burbuja del visitante;
 * en una tienda real, al catálogo (las reglas solo dejan al admin real).
 */
export async function guardarProducto(producto: Producto, modoDemo: boolean): Promise<void> {
  if (modoDemo && (await guardadoLocal('productos', producto.id, producto))) return;
  const [{ doc, setDoc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  const ruta = modoDemo
    ? doc(db, 'demoSesiones', uid, 'productos', producto.id)
    : doc(db, 'productos', producto.id);
  await setDoc(ruta, producto);
}

/** Quita los cambios del visitante y vuelve al producto original (solo demo). */
export async function restaurarProducto(id: string): Promise<void> {
  if (await guardadoLocal('productos', id, null)) return;
  const [{ deleteDoc, doc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  await deleteDoc(doc(db, 'demoSesiones', uid, 'productos', id));
}

/** Guarda una sección: en la demo, en la burbuja; en una tienda real, en `secciones`. */
export async function guardarSeccion(seccion: Seccion, modoDemo: boolean): Promise<void> {
  if (modoDemo && (await guardadoLocal('secciones', seccion.id, seccion))) return;
  const [{ doc, setDoc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  const ruta = modoDemo
    ? doc(db, 'demoSesiones', uid, 'secciones', seccion.id)
    : doc(db, 'secciones', seccion.id);
  await setDoc(ruta, seccion);
}

export async function restaurarSeccion(id: string): Promise<void> {
  if (await guardadoLocal('secciones', id, null)) return;
  const [{ deleteDoc, doc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  await deleteDoc(doc(db, 'demoSesiones', uid, 'secciones', id));
}

/**
 * Guarda los textos de un tema. En la demo van a la burbuja del
 * visitante; en una tienda real, a temporadas/{tema} (solo el admin real).
 */
export async function guardarTemporada(
  tema: string,
  textos: TextosTemporada,
  modoDemo: boolean,
): Promise<void> {
  if (modoDemo && (await guardadoLocal('temporadas', tema, textos))) return;
  const [{ doc, setDoc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  const ruta = modoDemo
    ? doc(db, 'demoSesiones', uid, 'temporadas', tema)
    : doc(db, 'temporadas', tema);
  await setDoc(ruta, textos);
}

/** Vuelve a los textos originales del tema (borra la edición de la burbuja). */
export async function restaurarTemporada(tema: string): Promise<void> {
  if (await guardadoLocal('temporadas', tema, null)) return;
  const [{ deleteDoc, doc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  await deleteDoc(doc(db, 'demoSesiones', uid, 'temporadas', tema));
}

/**
 * En una tienda real (sin demo), los textos de los temas salen de
 * temporadas/{tema}, que cualquiera puede leer.
 */
export async function escucharTemporadasPublicas(): Promise<void> {
  const [{ collection, onSnapshot }, { db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  onSnapshot(
    collection(db, 'temporadas'),
    (foto) => {
      ajustesTemporadas.value = new Map(foto.docs.map((d) => [d.id, d.data() as TextosTemporada]));
    },
    () => undefined,
  );
}
