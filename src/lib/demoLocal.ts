/**
 * La demo sin servidor (ADR-0010): hace lo mismo que functions/src/index.ts
 * con los datos de ejemplo, y guarda la burbuja en localStorage.
 *
 * Las reglas de negocio NO están aquí: se importan de functions/src/negocio,
 * las mismas que corren en el servidor. Las pestañas del mismo navegador se
 * enteran de los cambios con el evento "storage", así un pedido hecho en la
 * tienda aparece solo en el panel y en la moto.
 */
import {
  aplicarAccion,
  aplicarAccionCliente,
  ErrorEstado,
  type Opciones,
} from '../../functions/src/negocio/estados';
import {
  calcularEnvio,
  calcularPedido,
  ErrorPedido,
  validarEntrada,
} from '../../functions/src/negocio/pedido';
import { configTienda, inventario as inventarioBase, productos } from '@/datos/semilla';
import type { TextosTemporada } from '@/datos/temporadas';
import { idInventario, type Producto, type Seccion } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { CLAVE_LOCAL } from '@/lib/servidor';

export const UID_LOCAL = 'demo-local';

const CLAVE = 'demoLocal:datos';

/** En localStorage las fechas van como milisegundos. */
type PedidoGuardado = Omit<Pedido, 'creadoEn' | 'historial'> & {
  creadoEn: number;
  historial: { estado: Pedido['estado']; en: number; nota?: string; accion?: string }[];
};
interface NotaGuardada {
  id: string;
  texto: string;
  en: number;
}
interface Datos {
  ultimo: number;
  pedidos: PedidoGuardado[];
  notas: Record<string, NotaGuardada[]>;
  productos: Record<string, Producto>;
  secciones: Record<string, Seccion>;
  temporadas: Record<string, TextosTemporada>;
}
export type Coleccion = 'productos' | 'secciones' | 'temporadas';

const vacio = (): Datos => ({
  ultimo: 1000,
  pedidos: [],
  notas: {},
  productos: {},
  secciones: {},
  temporadas: {},
});

function leer(): Datos {
  try {
    return { ...vacio(), ...(JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Datos>) };
  } catch {
    return vacio();
  }
}

const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

function guardar(datos: Datos) {
  localStorage.setItem(CLAVE, JSON.stringify(datos));
  localStorage.setItem(CLAVE_LOCAL, String(Date.now()));
  avisar();
}

let conectado = false;
/** nueva: la burbuja anterior venció, se empieza de cero. */
export function empezar(nueva: boolean): void {
  if (nueva) localStorage.removeItem(CLAVE);
  localStorage.setItem(CLAVE_LOCAL, String(Date.now()));
  if (conectado || typeof window === 'undefined') return;
  conectado = true;
  window.addEventListener('storage', (e) => {
    if (e.key === CLAVE || e.key === null) avisar();
  });
}

export function reiniciar(): void {
  localStorage.removeItem(CLAVE);
  localStorage.removeItem(CLAVE_LOCAL);
  avisar();
}

function escuchar<T>(sacar: (d: Datos) => T, alCambiar: (valor: T) => void): () => void {
  const f = () => alCambiar(sacar(leer()));
  oyentes.add(f);
  f();
  return () => oyentes.delete(f);
}

/** Misma forma que el Timestamp de Firestore, con lo que usa la app. */
const fecha = (ms: number) =>
  ({ toMillis: () => ms, toDate: () => new Date(ms) }) as Pedido['creadoEn'];

const armar = (p: PedidoGuardado): Pedido => ({
  ...p,
  creadoEn: fecha(p.creadoEn),
  historial: p.historial.map((h) => ({ ...h, en: fecha(h.en) })),
});

export const escucharPedidos = (alCambiar: (p: Pedido[]) => void) =>
  escuchar((d) => [...d.pedidos].sort((a, b) => b.numero - a.numero).map(armar), alCambiar);

export const escucharPedido = (id: string, alCambiar: (p: Pedido | null) => void) =>
  escuchar((d) => {
    const p = d.pedidos.find((x) => x.id === id);
    return p ? armar(p) : null;
  }, alCambiar);

export const escucharNotas = (
  id: string,
  alCambiar: (n: { id: string; texto: string; en: Pedido['creadoEn'] }[]) => void,
) => escuchar((d) => (d.notas[id] ?? []).map((n) => ({ ...n, en: fecha(n.en) })), alCambiar);

export const escucharCambios = (alCambiar: (d: Pick<Datos, Coleccion>) => void) =>
  escuchar((d) => d, alCambiar);

export function guardarCambio(
  coleccion: Coleccion,
  id: string,
  valor: Producto | Seccion | TextosTemporada | null,
): void {
  const datos = leer();
  const mapa = datos[coleccion] as Record<string, unknown>;
  if (valor === null) delete mapa[id];
  else mapa[id] = valor;
  guardar(datos);
}

// ── Las operaciones, con los mismos nombres que las Functions ──

function cotizarEnvio(d: { lat?: number; lng?: number; subtotal?: number }) {
  if (!Number.isFinite(d.lat) || !Number.isFinite(d.lng)) throw new ErrorPedido('sin_ubicacion');
  if (configTienda.entregas.pausadas) throw new ErrorPedido('entregas_pausadas');
  return calcularEnvio(configTienda, { lat: d.lat!, lng: d.lng! }, Number(d.subtotal) || 0);
}

function crearPedido(entradaCruda: object) {
  const entrada = validarEntrada(entradaCruda);
  const datos = leer();
  const catalogo = new Map(productos.map((p) => [p.id, p]));
  const inventario = new Map(inventarioBase.map((i) => [i.id, { cantidad: i.cantidad }]));
  // Lo que el visitante editó como admin manda para él (igual que en el servidor)
  for (const editado of Object.values(datos.productos)) {
    catalogo.set(editado.id, editado);
    for (const pres of editado.presentaciones.filter((x) => x.disponible)) {
      const id = idInventario(configTienda.sucursalPrincipal, pres.codigoBarras);
      if ((inventario.get(id)?.cantidad ?? 0) === 0) inventario.set(id, { cantidad: 99 });
    }
  }
  const calculo = calcularPedido(configTienda, catalogo, inventario, entrada);
  const ahora = Date.now();
  const numero = datos.ultimo + 1;
  const id = `local-${numero}-${ahora.toString(36)}`;
  datos.ultimo = numero;
  datos.pedidos.push({
    id,
    numero,
    estado: 'pendiente',
    clienteUid: UID_LOCAL,
    demoSesion: UID_LOCAL,
    cliente: entrada.cliente,
    entrega: { ...entrada.entrega, distanciaKm: calculo.distanciaKm },
    pago: {
      metodo: entrada.pago.metodo,
      comprobante: entrada.pago.comprobante ?? null,
      estado: entrada.pago.metodo === 'sinpe' ? 'por_revisar' : 'al_recibir',
    },
    lineas: calculo.lineas,
    subtotal: calculo.subtotal,
    ahorro: calculo.ahorro,
    envio: calculo.envio,
    total: calculo.total,
    llevaAlcohol: calculo.llevaAlcohol,
    repartidorUid: null,
    historial: [{ estado: 'pendiente', en: ahora }],
    creadoEn: ahora,
  });
  guardar(datos);
  return { id, numero, total: calculo.total };
}

function buscar(datos: Datos, id?: string): PedidoGuardado {
  const p = datos.pedidos.find((x) => x.id === id);
  if (!p) throw new ErrorEstado('accion_invalida');
  return p;
}

function cambiarEstadoPedido(d: { pedidoId?: string; accion?: string } & Opciones) {
  const datos = leer();
  const p = buscar(datos, d.pedidoId);
  const accion = String(d.accion);
  const { estado } = aplicarAccion(p, accion, ['admin', 'repartidor'], d);
  p.estado = estado;
  p.historial.push({
    estado,
    accion,
    en: Date.now(),
    ...(d.motivo ? { nota: String(d.motivo).slice(0, 200) } : {}),
  });
  const alRecibir = p.pago.metodo !== 'sinpe';
  if (accion === 'confirmar') {
    if (!alRecibir) p.pago.estado = 'confirmado';
    // En la demo la moto es el visitante
    if (p.entrega.modo === 'domicilio' && configTienda.asignacionAutomatica)
      p.repartidorUid = UID_LOCAL;
  }
  if (accion === 'rechazarPago') p.pago.estado = 'rechazado';
  if (accion === 'entregarSinAlcohol') p.entregaParcial = 'sin_alcohol';
  if (['entregar', 'entregarSinAlcohol'].includes(accion) && alRecibir)
    p.pago.estado = 'confirmado';
  guardar(datos);
  return { estado };
}

function accionCliente(d: { pedidoId?: string; accion?: string; comprobante?: string }) {
  const datos = leer();
  const p = buscar(datos, d.pedidoId);
  const accion = String(d.accion);
  const cambio = aplicarAccionCliente(p, accion);
  if (accion === 'reenviarComprobante') {
    if (!d.comprobante) throw new ErrorPedido('pago_invalido');
    p.pago.comprobante = String(d.comprobante).slice(0, 300);
  }
  p.estado = cambio.estado;
  if (cambio.pago) Object.assign(p.pago, cambio.pago);
  p.historial.push({
    estado: cambio.estado,
    accion,
    en: Date.now(),
    ...(accion === 'cancelar' ? { nota: 'cliente' } : {}),
  });
  guardar(datos);
  return { estado: cambio.estado };
}

function anotarPedido(d: { pedidoId?: string; texto?: string }) {
  const texto = String(d.texto ?? '')
    .trim()
    .slice(0, 500);
  const datos = leer();
  const { id } = buscar(datos, d.pedidoId);
  if (texto) (datos.notas[id] ??= []).push({ id: String(Date.now()), texto, en: Date.now() });
  guardar(datos);
  return { ok: true };
}

const operaciones: Record<string, (datos: never) => unknown> = {
  cotizarEnvio,
  crearPedido,
  cambiarEstadoPedido,
  accionCliente,
  anotarPedido,
};

export async function llamar(nombre: string, datos: object): Promise<unknown> {
  try {
    const operacion = operaciones[nombre];
    if (!operacion) throw new ErrorEstado('sin_permiso');
    return operacion(datos as never);
  } catch (e) {
    // La forma de un error de las Functions: así lo entiende mensajeDeError
    if (e instanceof ErrorPedido)
      throw Object.assign(new Error(e.codigo, { cause: e }), { details: e.detalle });
    throw e;
  }
}
