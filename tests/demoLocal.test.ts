import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Pedido } from '../src/lib/pedidos';

// Node no trae localStorage: uno de mentira, limpio en cada prueba
const guardado = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => guardado.get(k) ?? null,
  setItem: (k: string, v: string) => void guardado.set(k, v),
  removeItem: (k: string) => void guardado.delete(k),
});

const local = await import('../src/lib/demoLocal');
const { configTienda, productos } = await import('../src/datos/semilla');
const ron = productos.find((p) => p.id === 'ron-tucan-anejo')!;
const cerca = { lat: configTienda.ubicacion.lat + 0.009, lng: configTienda.ubicacion.lng };

const pedido = (metodo = 'sinpe') => ({
  lineas: [{ productoId: ron.id, codigoBarras: ron.presentaciones[0]!.codigoBarras, cantidad: 1 }],
  entrega: { modo: 'domicilio', ubicacion: cerca },
  cliente: { nombre: 'Ana', telefono: '88888888' },
  pago: { metodo, comprobante: metodo === 'sinpe' ? '/comprobante.svg' : undefined },
});
const crear = (metodo?: string) =>
  local.llamar('crearPedido', pedido(metodo)) as Promise<{ id: string; numero: number }>;
const mover = (pedidoId: string, accion: string, extra = {}) =>
  local.llamar('cambiarEstadoPedido', { pedidoId, accion, ...extra });

function ver(id: string): Pedido {
  let visto: Pedido | null = null;
  local.escucharPedido(id, (p) => (visto = p))();
  return visto!;
}

describe('demo sin servidor', () => {
  beforeEach(() => guardado.clear());

  it('cotiza igual que el servidor y avisa si está fuera de cobertura', async () => {
    const r = await local.llamar('cotizarEnvio', { ...cerca, subtotal: 5000 });
    expect(r).toMatchObject({ envio: 1400 });
    const lejos = { lat: cerca.lat + 1, lng: cerca.lng };
    await expect(local.llamar('cotizarEnvio', lejos)).rejects.toMatchObject({
      message: 'fuera_de_cobertura',
    });
  });

  it('lleva un pedido SINPE de la tienda al panel y a la moto', async () => {
    const { id, numero } = await crear();
    expect(numero).toBe(1001);
    expect(ver(id)).toMatchObject({ estado: 'pendiente', pago: { estado: 'por_revisar' } });
    await mover(id, 'confirmar');
    expect(ver(id)).toMatchObject({
      repartidorUid: local.UID_LOCAL,
      pago: { estado: 'confirmado' },
    });
    for (const accion of ['preparar', 'salir']) await mover(id, accion);
    // Lleva licor: sin revisar la cédula no se entrega
    await expect(mover(id, 'entregar')).rejects.toMatchObject({ message: 'falta_cedula' });
    await mover(id, 'entregar', { cedulaVerificada: true });
    const final = ver(id);
    expect(final.estado).toBe('entregado');
    expect(final.historial).toHaveLength(5);
    expect(final.creadoEn.toMillis()).toBeGreaterThan(0);
  });

  it('respeta las mismas reglas de estados', async () => {
    const { id } = await crear();
    await expect(mover(id, 'entregar')).rejects.toBeTruthy();
    expect(ver(id).estado).toBe('pendiente');
  });

  it('usa el precio que el visitante cambió en el panel', async () => {
    const editado = {
      ...ron,
      presentaciones: ron.presentaciones.map((p) => ({ ...p, precio: 9000, precioOferta: null })),
    };
    local.guardarCambio('productos', ron.id, editado as typeof ron);
    const { id } = await crear();
    expect(ver(id).subtotal).toBe(9000);
  });

  it('avisa a quien escucha y se borra al reiniciar', async () => {
    const vistos: number[] = [];
    const dejar = local.escucharPedidos((p) => vistos.push(p.length));
    const { id } = await crear('datafono');
    await local.llamar('anotarPedido', { pedidoId: id, texto: 'Tocar el portón' });
    local.reiniciar();
    dejar();
    expect(vistos).toEqual([0, 1, 1, 0]);
  });
});
