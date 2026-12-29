/**
 * Pedidos en tiempo real para el panel y el repartidor, y las acciones
 * que cambian su estado (siempre por la Function cambiarEstadoPedido).
 */
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Query,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Pedido } from '@/lib/pedidos';
import { llamar, motorLocal } from '@/lib/servidor';

export type Vista = 'admin' | 'repartidor' | 'cliente';

/**
 * En la demo se leen los pedidos de la burbuja (ADR-0004); en una tienda
 * real, el admin ve los últimos 100 y el repartidor solo los suyos.
 */
function consulta(vista: Vista, uid: string, modoDemo: boolean): Query {
  const pedidos = collection(db, 'pedidos');
  if (modoDemo) return query(pedidos, where('demoSesion', '==', uid));
  if (vista === 'repartidor') return query(pedidos, where('repartidorUid', '==', uid));
  if (vista === 'cliente') return query(pedidos, where('clienteUid', '==', uid));
  return query(pedidos, orderBy('creadoEn', 'desc'), limit(100));
}

export function escucharPedidos(
  vista: Vista,
  uid: string,
  modoDemo: boolean,
  alCambiar: (pedidos: Pedido[]) => void,
  alFallar: (error: Error) => void,
): () => void {
  const local = motorLocal();
  if (local) return local.escucharPedidos(alCambiar);
  return onSnapshot(
    consulta(vista, uid, modoDemo),
    (foto) => {
      const pedidos = foto.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Pedido, 'id'>) }))
        // Los más nuevos primero (ordenar aquí evita un índice compuesto)
        .sort((a, b) => b.creadoEn.toMillis() - a.creadoEn.toMillis());
      alCambiar(pedidos);
    },
    alFallar,
  );
}

/** Un solo pedido; null si no existe. */
export function escucharPedido(
  id: string,
  alCambiar: (pedido: Pedido | null) => void,
  alFallar: () => void,
): () => void {
  const local = motorLocal();
  if (local) return local.escucharPedido(id, alCambiar);
  return onSnapshot(
    doc(db, 'pedidos', id),
    (d) => alCambiar(d.exists() ? { id: d.id, ...(d.data() as Omit<Pedido, 'id'>) } : null),
    alFallar,
  );
}

export interface Nota {
  id: string;
  texto: string;
  en: Timestamp | null;
}

/** Notas internas de un pedido (solo el panel). */
export function escucharNotas(id: string, alCambiar: (notas: Nota[]) => void): () => void {
  const local = motorLocal();
  if (local) return local.escucharNotas(id, alCambiar);
  return onSnapshot(
    query(collection(db, 'pedidos', id, 'notas'), orderBy('en', 'asc')),
    (foto) => alCambiar(foto.docs.map((n) => ({ id: n.id, ...(n.data() as Omit<Nota, 'id'>) }))),
    () => undefined,
  );
}

export async function cambiarEstado(
  pedidoId: string,
  accion: string,
  extra: { cedulaVerificada?: boolean; motivo?: string } = {},
): Promise<void> {
  await llamar('cambiarEstadoPedido', { pedidoId, accion, ...extra });
}

/**
 * Aviso sonoro de pedido nuevo: dos tonos generados con Web Audio, sin
 * archivos. Los navegadores solo dejan sonar después de un toque del
 * usuario, por eso el panel tiene el botón "Activar sonido".
 */
let audio: AudioContext | null = null;
export function prepararSonido(): void {
  audio ??= new AudioContext();
  void audio.resume();
}
export function sonarAviso(): void {
  if (!audio || audio.state !== 'running') return;
  const ahora = audio.currentTime;
  for (const [i, frecuencia] of [880, 1320].entries()) {
    const osc = audio.createOscillator();
    const volumen = audio.createGain();
    osc.frequency.value = frecuencia;
    volumen.gain.setValueAtTime(0.0001, ahora + i * 0.18);
    volumen.gain.exponentialRampToValueAtTime(0.3, ahora + i * 0.18 + 0.02);
    volumen.gain.exponentialRampToValueAtTime(0.0001, ahora + i * 0.18 + 0.16);
    osc.connect(volumen).connect(audio.destination);
    osc.start(ahora + i * 0.18);
    osc.stop(ahora + i * 0.18 + 0.17);
  }
}

/** Enlaces de navegación con coordenadas: sirven con cualquier proveedor (ADR-0005). */
export function enlacesRuta(lat: number, lng: number) {
  return {
    waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
    maps: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    osm: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`,
  };
}
