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
import type { Producto } from '@/lib/modelo';

export const CLAVE_DEMO_ACTIVA = 'demoActiva';

export const ajustes = signal<Ajustes>(new Map());

/** El producto como lo ve este visitante. Leerlo en un componente lo suscribe. */
export function productoVisible(producto: Producto): Producto {
  return conAjustes(producto, ajustes.value);
}

let iniciado = false;
export async function escucharBurbuja(): Promise<void> {
  if (iniciado) return;
  iniciado = true;
  const [{ onAuthStateChanged }, { collection, onSnapshot }, { auth, db }] = await Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  let dejar = () => {};
  onAuthStateChanged(auth, (usuario) => {
    dejar();
    if (!usuario) {
      ajustes.value = new Map();
      return;
    }
    dejar = onSnapshot(
      collection(db, 'demoSesiones', usuario.uid, 'productos'),
      (foto) => {
        ajustes.value = new Map(foto.docs.map((d) => [d.id, d.data() as Producto]));
      },
      () => undefined,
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
  const [{ deleteDoc, doc }, { auth, db }] = await Promise.all([
    import('firebase/firestore'),
    import('@/lib/firebase'),
  ]);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('sin_sesion');
  await deleteDoc(doc(db, 'demoSesiones', uid, 'productos', id));
}
