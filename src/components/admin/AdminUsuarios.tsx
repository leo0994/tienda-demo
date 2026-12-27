/**
 * Usuarios y roles (wireframe AdminUsuarios). Dar acceso usa la
 * Function asignarRol. En la demo se muestra un equipo de ejemplo.
 */
import { httpsCallable } from 'firebase/functions';
import { useState } from 'preact/hooks';
import type { ClaveUI, Idioma } from '@/i18n/ui';
import { formatear, usarTraducciones } from '@/i18n/utils';
import { mensajeDeError } from '@/lib/errores';
import { functions } from '@/lib/firebase';

const EQUIPO_DEMO = [
  { n: 'Dueño (ejemplo)', e: 'dueno@ejemplo.com', r: 'admin', m: '—' },
  { n: 'Encargada (ejemplo)', e: 'encargada@ejemplo.com', r: 'admin', m: '—' },
  { n: 'Repartidor 1 (ejemplo)', e: 'moto1@ejemplo.com', r: 'repartidor', m: 'Moto 1' },
  { n: 'Repartidor 2 (ejemplo)', e: 'moto2@ejemplo.com', r: 'repartidor', m: 'Moto 2' },
] as const;

export default function AdminUsuarios({ idioma, modoDemo }: { idioma: Idioma; modoDemo: boolean }) {
  const t = usarTraducciones(idioma);
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState<'admin' | 'repartidor'>('repartidor');
  const [moto, setMoto] = useState('Moto 1');
  const [estado, setEstado] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function darAcceso(ev: Event) {
    ev.preventDefault();
    if (modoDemo) return;
    setOcupado(true);
    setEstado('');
    try {
      await httpsCallable(functions, 'asignarRol')({ correo, rol, moto });
      setEstado(formatear(t('usuarios.listo'), { correo, rol: t(`rol.${rol}`) }));
      setCorreo('');
    } catch (e) {
      setEstado(mensajeDeError(e, idioma));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div class="detalle-admin__grilla">
      <section class="caja caja--sin-relleno">
        {/* PENDIENTE: en una tienda real, la lista sale de la colección usuarios */}
        <table class="tabla-pedidos tabla-pedidos--siempre">
          <thead>
            <tr>
              <th scope="col">{t('usuarios.col.nombre')}</th>
              <th scope="col">{t('usuarios.col.correo')}</th>
              <th scope="col">{t('usuarios.col.rol')}</th>
              <th scope="col">{t('usuarios.col.moto')}</th>
            </tr>
          </thead>
          <tbody>
            {EQUIPO_DEMO.map((u) => (
              <tr key={u.e}>
                <td>
                  <strong>{u.n}</strong>
                </td>
                <td>{u.e}</td>
                <td>
                  <span class={`chip ${u.r === 'admin' ? 'chip--pendiente' : 'chip--en_camino'}`}>
                    {t(`rol.${u.r}` as ClaveUI)}
                  </span>
                </td>
                <td>{u.m}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {modoDemo && <p class="ficha__descripcion caja__nota">{t('usuarios.demo')}</p>}
      </section>

      <div class="detalle-admin__columna">
        <form class="caja" onSubmit={darAcceso}>
          <h2>{t('usuarios.agregar')}</h2>
          <fieldset class="detalle-admin__columna sin-borde" disabled={modoDemo}>
            <label class="campo">
              {t('usuarios.correo')}
              <input
                type="email"
                required
                value={correo}
                placeholder="nombre@gmail.com"
                onInput={(e) => setCorreo(e.currentTarget.value)}
              />
            </label>
            <label class="campo">
              {t('usuarios.rol')}
              <select
                value={rol}
                onChange={(e) => setRol(e.currentTarget.value as 'admin' | 'repartidor')}
              >
                <option value="repartidor">{t('rol.repartidor')}</option>
                <option value="admin">{t('rol.admin')}</option>
              </select>
            </label>
            {rol === 'repartidor' && (
              <label class="campo">
                {t('usuarios.moto')}
                <select value={moto} onChange={(e) => setMoto(e.currentTarget.value)}>
                  {['Moto 1', 'Moto 2', 'Moto 3'].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            <button type="submit" class="boton-principal-grande" disabled={ocupado}>
              {t('usuarios.darAcceso')}
            </button>
          </fieldset>
          <small class="ficha__descripcion">{t('usuarios.nota')}</small>
          {estado && <p role="status">{estado}</p>}
        </form>
        <section class="caja">
          <h2>{t('usuarios.roles')}</h2>
          {(['admin', 'repartidor', 'cliente'] as const).map((r) => (
            <p key={r}>
              <strong>{t(`rol.${r}`)}:</strong> {t(`rol.${r}.desc`)}
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}
