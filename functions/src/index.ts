/**
 * Cloud Functions de la tienda.
 * Regla de oro: toda operación con reglas de negocio vive aquí,
 * nunca en el navegador (CLAUDE.md, regla 1).
 */
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { logger, setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall, onRequest, type CallableRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { idInventario, type ConfigTienda, type Inventario, type Producto } from '@/lib/modelo';
import { borrarConsulta, sembrar } from './demo/sembrar';
import { aplicarAccion, aplicarAccionCliente, ErrorEstado, type Papel } from './negocio/estados';
import {
  calcularEnvio,
  calcularPedido,
  ErrorPedido,
  validarEntrada,
  type EntradaPedido,
} from './negocio/pedido';

initializeApp();
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

setGlobalOptions({ region: 'us-central1', maxInstances: 2 });

const ZONA = 'America/Costa_Rica';
/** La burbuja de un visitante se borra tras 2 horas sin actividad. */
const VIDA_BURBUJA_MS = 2 * 60 * 60 * 1000;

/** Comprobación de que las Functions están vivas. */
export const salud = onRequest((_req, res) => {
  res.json({ ok: true, servicio: 'tienda-demo', hora: new Date().toISOString() });
});

// ── Ayudantes ────────────────────────────────────────────────

async function leerConfig(): Promise<ConfigTienda> {
  const doc = await db.doc('config/tienda').get();
  if (!doc.exists) throw new HttpsError('failed-precondition', 'sin_config');
  return doc.data() as ConfigTienda;
}

function exigirSesion(req: CallableRequest): string {
  if (!req.auth) throw new HttpsError('unauthenticated', 'sin_sesion');
  return req.auth.uid;
}

/** Convierte un error de negocio en un error que entiende el navegador. */
function aHttps(error: unknown): never {
  if (error instanceof ErrorEstado) throw new HttpsError('failed-precondition', error.codigo);
  if (error instanceof ErrorPedido) {
    throw new HttpsError('failed-precondition', error.codigo, error.detalle);
  }
  if (error instanceof HttpsError) throw error;
  logger.error(error);
  throw new HttpsError('internal', 'error_interno');
}

async function tocarBurbuja(uid: string) {
  await db
    .doc(`demoSesiones/${uid}`)
    .set({ ultimaActividad: FieldValue.serverTimestamp() }, { merge: true });
}

// ── Modo demo ────────────────────────────────────────────────

/**
 * Marca una sesión anónima como sesión de la demo (ADR-0004).
 * Solo funciona si la tienda está en modo demo: en una instalación real
 * nadie puede darse permisos así.
 */
export const asignarRolDemo = onCall(async (req) => {
  const uid = exigirSesion(req);
  const config = await leerConfig();
  if (!config.modoDemo) throw new HttpsError('permission-denied', 'no_es_demo');
  if (req.auth?.token.demo !== true) {
    await getAuth().setCustomUserClaims(uid, { demo: true });
  }
  await tocarBurbuja(uid);
  return { ok: true };
});

/** Borra la burbuja de un visitante: sus pedidos, sus datos y su sesión. */
async function borrarBurbuja(uid: string) {
  await borrarConsulta(db, db.collection('pedidos').where('demoSesion', '==', uid));
  await db.recursiveDelete(db.doc(`demoSesiones/${uid}`));
  await getAuth()
    .deleteUser(uid)
    .catch(() => undefined);
}

/** Botón "Reiniciar demo" de la franja (ADR-0004). */
export const reiniciarBurbuja = onCall(async (req) => {
  const uid = exigirSesion(req);
  if (req.auth?.token.demo !== true) throw new HttpsError('permission-denied', 'no_es_demo');
  await borrarBurbuja(uid);
  return { ok: true };
});

/** Vuelve a cargar los datos de ejemplo cada noche. */
export const reiniciarDemo = onSchedule({ schedule: '0 3 * * *', timeZone: ZONA }, async () => {
  const config = await db.doc('config/tienda').get();
  if (config.exists && config.data()?.modoDemo === false) {
    logger.warn('La tienda no está en modo demo: no se reinicia nada.');
    return;
  }
  const escritos = await sembrar(db);
  logger.info(`Demo reiniciada: ${escritos} documentos.`);
});

/** Borra las burbujas sin actividad en las últimas 2 horas, con sus pedidos. */
export const limpiarBurbujas = onSchedule(
  { schedule: 'every 60 minutes', timeZone: ZONA },
  async () => {
    const limite = Timestamp.fromMillis(Date.now() - VIDA_BURBUJA_MS);
    const viejas = await db.collection('demoSesiones').where('ultimaActividad', '<', limite).get();
    for (const burbuja of viejas.docs) await borrarBurbuja(burbuja.id);
    logger.info(`Burbujas borradas: ${viejas.size}`);
  },
);

// ── Pedidos ──────────────────────────────────────────────────

/** Calcula el envío a un punto, para mostrarlo en el checkout antes de pedir. */
export const cotizarEnvio = onCall(async (req) => {
  try {
    const { lat, lng, subtotal } = (req.data ?? {}) as {
      lat?: number;
      lng?: number;
      subtotal?: number;
    };
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new ErrorPedido('sin_ubicacion');
    const config = await leerConfig();
    if (config.entregas.pausadas) throw new ErrorPedido('entregas_pausadas');
    return calcularEnvio(config, { lat: lat!, lng: lng! }, Number(subtotal) || 0);
  } catch (error) {
    aHttps(error);
  }
});

/**
 * Crea un pedido. El navegador solo manda códigos y cantidades: los
 * precios, el envío y el stock se revisan aquí, dentro de una
 * transacción. El stock se descuenta al confirmar (alcance.md).
 */
export const crearPedido = onCall(async (req) => {
  const uid = exigirSesion(req);
  try {
    const entrada: EntradaPedido = validarEntrada(req.data);
    const config = await leerConfig();
    const esDemo = config.modoDemo && req.auth?.token.demo === true;

    const resultado = await db.runTransaction(async (tx) => {
      const idsProducto = [...new Set(entrada.lineas.map((l) => l.productoId))];
      const docsProducto = await tx.getAll(...idsProducto.map((id) => db.doc(`productos/${id}`)));
      const productos = new Map(
        docsProducto.filter((d) => d.exists).map((d) => [d.id, d.data() as Producto]),
      );
      const refsInventario = entrada.lineas.map((l) =>
        db.doc(`inventario/${idInventario(config.sucursalPrincipal, l.codigoBarras)}`),
      );
      const docsInventario = await tx.getAll(...refsInventario);
      const inventario = new Map(
        docsInventario.filter((d) => d.exists).map((d) => [d.id, d.data() as Inventario]),
      );

      // Demo: los productos que el visitante editó como admin mandan para
      // él (ADR-0004). Si marcó disponible algo agotado en la base, se le
      // deja pedirlo: en la demo el stock base no se descuenta.
      if (esDemo) {
        const docsBurbuja = await tx.getAll(
          ...idsProducto.map((id) => db.doc(`demoSesiones/${uid}/productos/${id}`)),
        );
        for (const d of docsBurbuja.filter((x) => x.exists)) {
          const editado = d.data() as Producto;
          productos.set(d.id, editado);
          for (const pres of editado.presentaciones.filter((x) => x.disponible)) {
            const id = idInventario(config.sucursalPrincipal, pres.codigoBarras);
            if ((inventario.get(id)?.cantidad ?? 0) === 0) {
              inventario.set(id, { cantidad: 99 } as Inventario);
            }
          }
        }
      }

      const calculo = calcularPedido(config, productos, inventario, entrada);

      // Número de pedido corto y correlativo
      const contadorRef = db.doc('contadores/pedidos');
      const contador = await tx.get(contadorRef);
      const numero = (contador.data()?.ultimo ?? 1000) + 1;
      tx.set(contadorRef, { ultimo: numero }, { merge: true });

      const ahora = Timestamp.now();
      const ref = db.collection('pedidos').doc();
      tx.set(ref, {
        numero,
        estado: 'pendiente',
        clienteUid: uid,
        demoSesion: esDemo ? uid : null,
        sucursalId: config.sucursalPrincipal,
        cliente: entrada.cliente,
        entrega: { ...entrada.entrega, distanciaKm: calculo.distanciaKm },
        pago: {
          metodo: entrada.pago.metodo,
          comprobante: entrada.pago.comprobante ?? null,
          estado: entrada.pago.metodo === 'sinpe' ? 'por_revisar' : 'al_recibir',
        },
        ...calculo,
        idioma: entrada.idioma,
        repartidorUid: null,
        historial: [{ estado: 'pendiente', en: ahora }],
        creadoEn: ahora,
        actualizadoEn: ahora,
      });
      return { id: ref.id, numero, total: calculo.total };
    });

    if (esDemo) await tocarBurbuja(uid);
    return resultado;
  } catch (error) {
    aHttps(error);
  }
});

/**
 * Cambia el estado de un pedido (panel y repartidor). Las transiciones y
 * los permisos están en negocio/estados.ts. Al confirmar se descuenta el
 * stock en la misma transacción; al cancelar se devuelve.
 *
 * En la demo, el visitante tiene los papeles de admin y repartidor sobre
 * los pedidos de su burbuja, y el stock base no se toca: si no, unos
 * pocos visitantes dejarían la tienda de ejemplo sin productos hasta el
 * reinicio nocturno.
 */
export const cambiarEstadoPedido = onCall(async (req) => {
  const uid = exigirSesion(req);
  try {
    const { pedidoId, accion, cedulaVerificada, motivo } = (req.data ?? {}) as {
      pedidoId?: string;
      accion?: string;
      cedulaVerificada?: boolean;
      motivo?: string;
    };
    if (!pedidoId || !accion) throw new ErrorEstado('accion_invalida');
    const config = await leerConfig();
    const ref = db.doc(`pedidos/${pedidoId}`);

    const resultado = await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new HttpsError('not-found', 'pedido_no_existe');
      const pedido = doc.data() as {
        estado: Parameters<typeof aplicarAccion>[0]['estado'];
        entrega: { modo: 'domicilio' | 'retiro' };
        llevaAlcohol: boolean;
        pago: { metodo: string; estado: string };
        demoSesion: string | null;
        repartidorUid: string | null;
        lineas: { productoId: string; codigoBarras: string; cantidad: number }[];
      };

      // ¿Qué papeles tiene quien pide el cambio sobre este pedido?
      const token = req.auth!.token;
      const enBurbuja = config.modoDemo && token.demo === true && pedido.demoSesion === uid;
      const papeles: Papel[] = enBurbuja
        ? ['admin', 'repartidor']
        : token.demo === true
          ? []
          : [
              ...(token.rol === 'admin' ? (['admin'] as const) : []),
              ...(token.rol === 'repartidor' && pedido.repartidorUid === uid
                ? (['repartidor'] as const)
                : []),
            ];

      const cambio = aplicarAccion(pedido, accion, papeles, { cedulaVerificada, motivo });
      const tocarStock = !enBurbuja && (cambio.descontarStock || cambio.devolverStock);

      // Transacción: primero todas las lecturas, después las escrituras.
      const lecturasStock = tocarStock
        ? await Promise.all(
            pedido.lineas.map(async (l) => {
              const invRef = db.doc(
                `inventario/${idInventario(config.sucursalPrincipal, l.codigoBarras)}`,
              );
              const prodRef = db.doc(`productos/${l.productoId}`);
              const [inv, prod] = await Promise.all([tx.get(invRef), tx.get(prodRef)]);
              return { l, invRef, prodRef, inv, prod };
            }),
          )
        : [];

      for (const { l, invRef, prodRef, inv, prod } of lecturasStock) {
        const cantidad = (inv.data()?.cantidad as number | undefined) ?? 0;
        const nueva = cambio.descontarStock ? cantidad - l.cantidad : cantidad + l.cantidad;
        if (nueva < 0) {
          throw new ErrorPedido('sin_stock_suficiente', {
            producto: (prod.data() as Producto | undefined)?.nombre.es ?? l.productoId,
            disponibles: cantidad,
          });
        }
        tx.set(invRef, { cantidad: nueva }, { merge: true });
        // "Agotado" automático (alcance.md)
        const producto = prod.data() as Producto | undefined;
        if (producto && (nueva === 0 || cantidad === 0)) {
          tx.update(prodRef, {
            presentaciones: producto.presentaciones.map((p) =>
              p.codigoBarras === l.codigoBarras ? { ...p, disponible: nueva > 0 } : p,
            ),
          });
        }
      }

      const ahora = Timestamp.now();
      const cambios: Record<string, unknown> = {
        estado: cambio.estado,
        actualizadoEn: ahora,
        historial: FieldValue.arrayUnion({
          estado: cambio.estado,
          accion,
          en: ahora,
          por: uid,
          ...(motivo ? { nota: String(motivo).slice(0, 200) } : {}),
        }),
      };
      if (accion === 'confirmar' && pedido.pago.metodo === 'sinpe')
        cambios['pago.estado'] = 'confirmado';
      if (accion === 'rechazarPago') cambios['pago.estado'] = 'rechazado';
      if (accion === 'entregarSinAlcohol') {
        cambios.entregaParcial = 'sin_alcohol';
        if (pedido.pago.metodo !== 'sinpe') cambios['pago.estado'] = 'confirmado';
      }
      if (accion === 'entregar') {
        if (pedido.pago.metodo !== 'sinpe') cambios['pago.estado'] = 'confirmado';
        if (pedido.llevaAlcohol) cambios.cedulaVerificada = true;
      }
      // Asignación automática de moto (en la demo, la moto es el visitante).
      // PENDIENTE: en una instalación real, elegir la moto libre.
      if (
        accion === 'confirmar' &&
        pedido.entrega.modo === 'domicilio' &&
        config.asignacionAutomatica
      ) {
        cambios.repartidorUid = enBurbuja ? uid : pedido.repartidorUid;
      }
      tx.update(ref, cambios);
      return { estado: cambio.estado };
    });

    if (config.modoDemo) await tocarBurbuja(uid);
    return resultado;
  } catch (error) {
    aHttps(error);
  }
});

/**
 * Nota interna en un pedido (wireframe AdminPedidoDetalle). Va en una
 * subcolección para que el cliente, que puede leer su pedido, no la vea.
 */
export const anotarPedido = onCall(async (req) => {
  const uid = exigirSesion(req);
  const { pedidoId, texto } = (req.data ?? {}) as { pedidoId?: string; texto?: string };
  const limpio = String(texto ?? '')
    .trim()
    .slice(0, 500);
  if (!pedidoId || !limpio) throw new HttpsError('invalid-argument', 'nota_vacia');
  const pedido = await db.doc(`pedidos/${pedidoId}`).get();
  if (!pedido.exists) throw new HttpsError('not-found', 'pedido_no_existe');
  const token = req.auth!.token;
  const enBurbuja = token.demo === true && pedido.data()?.demoSesion === uid;
  if (!enBurbuja && (token.demo === true || token.rol !== 'admin')) {
    throw new HttpsError('permission-denied', 'sin_permiso');
  }
  await pedido.ref
    .collection('notas')
    .add({ texto: limpio, por: uid, en: FieldValue.serverTimestamp() });
  return { ok: true };
});

/**
 * Da acceso al equipo (wireframe AdminUsuarios): busca la cuenta de
 * Google por correo y le pone el rol como custom claim. Solo un admin
 * real puede hacerlo; en la demo no se dan accesos.
 */
export const asignarRol = onCall(async (req) => {
  exigirSesion(req);
  const token = req.auth!.token;
  if (token.demo === true || token.rol !== 'admin') {
    throw new HttpsError('permission-denied', 'sin_permiso');
  }
  const { correo, rol, moto } = (req.data ?? {}) as {
    correo?: string;
    rol?: string;
    moto?: string;
  };
  if (!['admin', 'repartidor', 'cliente'].includes(String(rol))) {
    throw new HttpsError('invalid-argument', 'rol_invalido');
  }
  const usuario = await getAuth()
    .getUserByEmail(
      String(correo ?? '')
        .trim()
        .toLowerCase(),
    )
    .catch(() => null);
  if (!usuario) throw new HttpsError('not-found', 'usuario_no_existe');
  const claims = rol === 'cliente' ? {} : { rol };
  await getAuth().setCustomUserClaims(usuario.uid, claims);
  await db.doc(`usuarios/${usuario.uid}`).set(
    {
      nombre: usuario.displayName ?? '',
      correo: usuario.email,
      rol,
      moto: rol === 'repartidor' ? String(moto ?? '').slice(0, 40) : null,
      actualizadoEn: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return { ok: true };
});

/**
 * Acciones del cliente sobre su propio pedido (wireframe PagoRechazado):
 * cancelar mientras está pendiente, o subir otro comprobante / pagar al
 * recibir si la tienda rechazó el SINPE.
 */
export const accionCliente = onCall(async (req) => {
  const uid = exigirSesion(req);
  try {
    const { pedidoId, accion, comprobante } = (req.data ?? {}) as {
      pedidoId?: string;
      accion?: string;
      comprobante?: string;
    };
    if (!pedidoId || !accion) throw new ErrorEstado('accion_invalida');
    const ref = db.doc(`pedidos/${pedidoId}`);
    const resultado = await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists || doc.data()?.clienteUid !== uid)
        throw new HttpsError('not-found', 'pedido_no_existe');
      const pedido = doc.data() as Parameters<typeof aplicarAccionCliente>[0];
      const cambio = aplicarAccionCliente(pedido, accion);
      if (accion === 'reenviarComprobante' && !comprobante) throw new ErrorPedido('pago_invalido');
      const ahora = Timestamp.now();
      tx.update(ref, {
        estado: cambio.estado,
        actualizadoEn: ahora,
        ...(cambio.pago
          ? { 'pago.metodo': cambio.pago.metodo, 'pago.estado': cambio.pago.estado }
          : {}),
        ...(accion === 'reenviarComprobante'
          ? { 'pago.comprobante': String(comprobante).slice(0, 300) }
          : {}),
        historial: FieldValue.arrayUnion({
          estado: cambio.estado,
          accion,
          en: ahora,
          por: uid,
          ...(accion === 'cancelar' ? { nota: 'cliente' } : {}),
        }),
      });
      return { estado: cambio.estado };
    });
    await tocarBurbuja(uid);
    return resultado;
  } catch (error) {
    aHttps(error);
  }
});
