/**
 * Sesión del visitante.
 *
 * En la demo (ADR-0004) se entra con una sesión anónima y la Function
 * asignarRolDemo la marca como demo. La misma sesión sirve para las 3
 * apps, así un visitante ve en el panel el pedido que hizo como cliente.
 * Firebase guarda la sesión en el navegador: se comparte entre pestañas.
 */
import { onAuthStateChanged, signInAnonymously, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { activarLocal, llamar, localVigente, motorLocal } from '@/lib/servidor';

function usuarioListo(): Promise<User | null> {
  return new Promise((resolver) => {
    const dejar = onAuthStateChanged(auth, (usuario) => {
      dejar();
      resolver(usuario);
    });
  });
}

/** Cuánto se espera al servidor de la demo antes de seguir sin él. */
const ESPERA_MS = 6000;

async function entrarEnServidor(): Promise<User> {
  const usuario = (await usuarioListo()) ?? (await signInAnonymously(auth)).user;
  const token = await usuario.getIdTokenResult();
  if (token.claims.demo !== true) {
    await llamar('asignarRolDemo');
    // Pedir un token nuevo para que traiga el claim recién puesto
    await usuario.getIdToken(true);
  }
  return usuario;
}

/**
 * Asegura una sesión de demo y devuelve el usuario. Si el servidor no
 * responde (Functions sin desplegar, sin internet…), la demo sigue dentro
 * del navegador (ADR-0010): nadie se queda a medio pedido.
 */
export async function entrarDemo(): Promise<User> {
  let usuario: User | null = null;
  if (!motorLocal() && !localVigente()) {
    try {
      usuario = await Promise.race([
        entrarEnServidor(),
        new Promise<never>((_, fallar) =>
          setTimeout(() => fallar(new Error('sin_servidor')), ESPERA_MS),
        ),
      ]);
    } catch (error) {
      console.info('La demo sigue en el navegador: el servidor no respondió.', error);
    }
  }
  if (!usuario) {
    const { UID_LOCAL } = await activarLocal();
    usuario = { uid: UID_LOCAL, email: null, displayName: null } as User;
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
  if (motorLocal() || localVigente()) {
    (await activarLocal()).reiniciar();
    return;
  }
  const usuario = await usuarioListo();
  if (usuario) {
    await llamar('reiniciarBurbuja');
    await signOut(auth);
  }
}
