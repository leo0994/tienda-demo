/**
 * Recorrido completo contra los emuladores (Auth, Firestore y Functions):
 * entrar a la demo, cotizar el envío, crear un pedido y leerlo.
 *   npm run test:integracion
 */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously, signOut } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { beforeAll, describe, expect, it } from 'vitest';
import { configTienda, productos } from '../../src/datos/semilla';

const app = initializeApp({ projectId: 'demo-tienda', apiKey: 'demo', authDomain: 'demo' });
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, 'us-central1');
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(db, '127.0.0.1', 8080);
connectFunctionsEmulator(functions, '127.0.0.1', 5001);

const llamar = <T>(nombre: string, datos: unknown) =>
  httpsCallable<unknown, T>(functions, nombre)(datos).then((r) => r.data);

let idPedido = '';
const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;
const cerca = { lat: configTienda.ubicacion.lat + 0.009, lng: configTienda.ubicacion.lng };

beforeAll(async () => {
  await signInAnonymously(auth);
  await llamar('asignarRolDemo', {});
  await auth.currentUser!.getIdToken(true);
});

describe('recorrido del cliente en la demo', () => {
  it('la sesión anónima queda marcada como demo', async () => {
    const token = await auth.currentUser!.getIdTokenResult();
    expect(token.claims.demo).toBe(true);
  });

  it('cotiza el envío en el servidor', async () => {
    const r = await llamar<{ envio: number }>('cotizarEnvio', { ...cerca, subtotal: 5000 });
    expect(r.envio).toBe(1400);
  });

  it('crea el pedido con los precios del servidor y se puede leer', async () => {
    const r = await llamar<{ id: string; numero: number; total: number }>('crearPedido', {
      lineas: [
        { productoId: ron.id, codigoBarras: ron.presentaciones[0]!.codigoBarras, cantidad: 1 },
      ],
      entrega: { modo: 'domicilio', ubicacion: cerca, referencia: 'Portón negro' },
      cliente: { nombre: 'Ana Prueba', telefono: '8888-8888' },
      pago: { metodo: 'sinpe', comprobante: '/demo/comprobante-sinpe.svg' },
    });
    expect(r.total).toBe(14300);
    const pedido = await getDoc(doc(db, 'pedidos', r.id));
    expect(pedido.data()?.estado).toBe('pendiente');
    expect(pedido.data()?.demoSesion).toBe(auth.currentUser!.uid);
    expect(pedido.data()?.pago.estado).toBe('por_revisar');
    idPedido = r.id;
  });

  it('el visitante confirma como admin y entrega como repartidor', async () => {
    const cambiar = (accion: string, extra = {}) =>
      llamar<{ estado: string }>('cambiarEstadoPedido', { pedidoId: idPedido, accion, ...extra });
    expect((await cambiar('confirmar')).estado).toBe('confirmado');
    const confirmado = (await getDoc(doc(db, 'pedidos', idPedido))).data();
    expect(confirmado?.repartidorUid).toBe(auth.currentUser!.uid);
    expect(confirmado?.pago.estado).toBe('confirmado');
    expect((await cambiar('salir')).estado).toBe('en_camino');
    // Lleva ron: sin cédula no se entrega
    await expect(cambiar('entregar')).rejects.toThrow('falta_cedula');
    expect((await cambiar('entregar', { cedulaVerificada: true })).estado).toBe('entregado');
  });

  it('el equipo agrega notas internas al pedido', async () => {
    await llamar('anotarPedido', { pedidoId: idPedido, texto: 'Llamar al llegar' });
    const notas = await getDocs(collection(db, 'pedidos', idPedido, 'notas'));
    expect(notas.docs[0]?.data().texto).toBe('Llamar al llegar');
  });

  it('con el SINPE rechazado, el cliente sube otro comprobante', async () => {
    const r = await llamar<{ id: string }>('crearPedido', {
      lineas: [
        { productoId: ron.id, codigoBarras: ron.presentaciones[0]!.codigoBarras, cantidad: 1 },
      ],
      entrega: { modo: 'retiro' },
      cliente: { nombre: 'Ana Prueba', telefono: '88888888' },
      pago: { metodo: 'sinpe', comprobante: '/demo/comprobante-sinpe.svg' },
    });
    await llamar('cambiarEstadoPedido', { pedidoId: r.id, accion: 'rechazarPago' });
    await llamar('accionCliente', {
      pedidoId: r.id,
      accion: 'reenviarComprobante',
      comprobante: '/demo/comprobante-sinpe.svg',
    });
    const pedido = (await getDoc(doc(db, 'pedidos', r.id))).data();
    expect(pedido?.pago.estado).toBe('por_revisar');
    expect(
      (await llamar<{ estado: string }>('accionCliente', { pedidoId: r.id, accion: 'cancelar' }))
        .estado,
    ).toBe('cancelado');
  });

  it('reiniciar la demo borra los pedidos de la burbuja', async () => {
    await llamar('reiniciarBurbuja', {});
    // La sesión se borró: como en la app, se cierra y entra un usuario nuevo
    await signOut(auth);
    await signInAnonymously(auth);
    await llamar('asignarRolDemo', {});
    await auth.currentUser!.getIdToken(true);
    await expect(getDoc(doc(db, 'pedidos', idPedido))).rejects.toThrow();
  });

  it('el pedido usa el precio que el visitante cambió como admin', async () => {
    const uid = auth.currentUser!.uid;
    const editado = {
      ...ron,
      presentaciones: ron.presentaciones.map((p, i) =>
        i === 0 ? { ...p, precio: 10000, precioOferta: 5000 } : p,
      ),
    };
    await setDoc(doc(db, 'demoSesiones', uid, 'productos', ron.id), editado);
    const r = await llamar<{ total: number }>('crearPedido', {
      lineas: [
        { productoId: ron.id, codigoBarras: ron.presentaciones[0]!.codigoBarras, cantidad: 1 },
      ],
      entrega: { modo: 'retiro' },
      cliente: { nombre: 'Ana Prueba', telefono: '88888888' },
      pago: { metodo: 'tienda' },
    });
    expect(r.total).toBe(5000);
  });

  it('rechaza un pedido fuera de cobertura', async () => {
    await expect(
      llamar('crearPedido', {
        lineas: [
          { productoId: ron.id, codigoBarras: ron.presentaciones[0]!.codigoBarras, cantidad: 1 },
        ],
        entrega: { modo: 'domicilio', ubicacion: { lat: 10.5, lng: -84 } },
        cliente: { nombre: 'Ana', telefono: '88888888' },
        pago: { metodo: 'datafono' },
      }),
    ).rejects.toThrow('fuera_de_cobertura');
  });
});
