/** Mi cuenta (wireframe Cuenta): mis pedidos, volver a pedir y cerrar sesión. */
import { useEffect, useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import { productoVisible } from '@/lib/ajustesEnVivo';
import { volverAPedir } from '@/lib/carrito';
import { auth } from '@/lib/firebase';
import { formatoColones, type Producto } from '@/lib/modelo';
import type { Pedido } from '@/lib/pedidos';
import { escucharPedidos } from '@/lib/pedidosEnVivo';
import { entrarDemo, reiniciarDemo } from '@/lib/sesion';

interface Props {
  idioma: Idioma;
  modoDemo: boolean;
  productos: Producto[];
}

export function disponibleEn(productos: Producto[]) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  return (productoId: string, codigoBarras: string) => {
    const base = porId.get(productoId);
    if (!base) return false;
    const p = productoVisible(base);
    return (
      p.activo && p.presentaciones.some((x) => x.codigoBarras === codigoBarras && x.disponible)
    );
  };
}

export default function CuentaVista({ idioma, modoDemo, productos }: Props) {
  const t = usarTraducciones(idioma);
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [correo, setCorreo] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let dejar = () => {};
    void (modoDemo ? entrarDemo() : Promise.resolve(auth.currentUser))
      .then((usuario) => {
        if (!usuario) {
          location.href = `/${idioma}/tienda/entrar/`;
          return;
        }
        setCorreo(usuario.email);
        dejar = escucharPedidos('cliente', usuario.uid, modoDemo, setPedidos, () => setPedidos([]));
      })
      .catch(() => setPedidos([]));
    return () => dejar();
  }, [modoDemo]);

  function repetir(p: Pedido) {
    const r = volverAPedir(p.lineas, disponibleEn(productos));
    setAviso(
      t('cuenta.agregado') +
        (r.faltantes ? ` ${formatear(t('cuenta.algunosNo'), { n: r.faltantes })}` : ''),
    );
  }

  async function cerrar() {
    if (modoDemo) await reiniciarDemo().catch(() => undefined);
    else await (await import('firebase/auth')).signOut(auth);
    localStorage.removeItem('demoActiva');
    location.href = `/${idioma}/`;
  }

  return (
    <div class="cuenta">
      <section class="caja cuenta__perfil">
        <span class="cuenta__avatar" aria-hidden="true">
          {modoDemo ? 'D' : (correo?.[0] ?? '?').toUpperCase()}
        </span>
        <div>
          <h2>{modoDemo ? t('cuenta.demo') : correo}</h2>
          <p class="ficha__descripcion">
            {modoDemo
              ? t('cuenta.demo.desc')
              : formatear(t('cuenta.google'), { correo: correo ?? '' })}
          </p>
        </div>
      </section>

      <section class="caja">
        <h2>{t('cuenta.direcciones')}</h2>
        {/* PENDIENTE: guardar direcciones con su pin (usuarios/{uid}.direcciones) */}
        <p class="ficha__descripcion">{t('cuenta.direcciones.pendiente')}</p>
      </section>

      <section class="caja">
        <h2>{t('cuenta.pedidos')}</h2>
        {aviso && (
          <p class="aviso-envio aviso-envio--listo" role="status">
            {aviso} <a href={`/${idioma}/tienda/carrito/`}>{t('producto.verCarrito')}</a>
          </p>
        )}
        {!pedidos ? (
          <p class="ficha__descripcion">{t('admin.cargando')}</p>
        ) : pedidos.length === 0 ? (
          <p class="ficha__descripcion">{t('cuenta.sinPedidos')}</p>
        ) : (
          <ul class="lista-pedidos" role="list">
            {pedidos.map((p) => (
              <li key={p.id} class="pedido-cuenta">
                <div>
                  <strong>#{p.numero}</strong>{' '}
                  <span class={`chip chip--${p.estado}`}>{t(`estado.${p.estado}` as ClaveUI)}</span>
                  <small>
                    {p.creadoEn.toDate().toLocaleString(idioma === 'es' ? 'es-CR' : 'en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · {formatoColones(p.total, idioma)}
                  </small>
                </div>
                <div class="pedido-cuenta__acciones">
                  <a class="boton-borde" href={`/${idioma}/tienda/pedido/?id=${p.id}`}>
                    {t('cuenta.verPedido')}
                  </a>
                  <button type="button" class="boton-principal-grande" onClick={() => repetir(p)}>
                    {t('cuenta.volverPedir')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button type="button" class="enlace-boton" onClick={cerrar}>
        {t('cuenta.cerrar')}
      </button>
    </div>
  );
}
