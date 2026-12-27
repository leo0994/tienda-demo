/**
 * Sesión del visitante.
 *
 * En la demo (ADR-0004) se entra con una sesión anónima y la Function
 * asignarRolDemo la marca como demo. La misma sesión sirve para las 3
 * apps, así un visitante ve en el panel el pedido que hizo como cliente.
 * Firebase guarda la sesión en el navegador: se comparte entre pestañas.
 */
import { onAuthStateChanged, signInAnonymously, signOut, type User } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { auth, functions } from '@/lib/firebase';

function usuarioListo(): Promise<User | null> {
  return new Promise((resolver) => {
    const dejar = onAuthStateChanged(auth, (usuario) => {
      dejar();
      resolver(usuario);
    });
  });
}

/** Asegura una sesión de demo y devuelve el usuario. */
export async function entrarDemo(): Promise<User> {
  const usuario = (await usuarioListo()) ?? (await signInAnonymously(auth)).user;
  const token = await usuario.getIdTokenResult();
  if (token.claims.demo !== true) {
    await httpsCallable(functions, 'asignarRolDemo')({});
    // Pedir un token nuevo para que traiga el claim recién puesto
    await usuario.getIdToken(true);
  }
  try {
    // La tienda escucha los cambios del admin solo si hay sesión de demo
    localStorage.setItem('demoActiva', 'si');
  } catch {
    // sin almacenamiento
  }
  return usuario;
}

/** La cuenta entró, pero no tiene el rol que pide esta pantalla. */
export class SinAcceso extends Error {
  constructor(readonly correo: string | null) {
    super('sin_acceso');
  }
}

/**
 * Sesión para el panel y la app del repartidor. En la demo entra solo;
 * en una tienda real exige una cuenta con el rol (custom claim `rol`).
 */
export async function sesionDelEquipo(
  modoDemo: boolean,
  papeles: ('admin' | 'repartidor')[],
): Promise<User> {
  if (modoDemo) return entrarDemo();
  const usuario = await usuarioListo();
  if (!usuario) throw new SinAcceso(null);
  const { claims } = await usuario.getIdTokenResult();
  if (!papeles.includes(claims.rol as 'admin')) throw new SinAcceso(usuario.email);
  return usuario;
}

/** "Reiniciar demo": borra la burbuja en el servidor y cierra la sesión. */
export async function reiniciarDemo(): Promise<void> {
  const usuario = await usuarioListo();
  if (usuario) {
    await httpsCallable(functions, 'reiniciarBurbuja')({});
    await signOut(auth);
  }
}
