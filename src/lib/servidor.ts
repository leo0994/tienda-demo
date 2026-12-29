/**
 * Con quién habla la app: las Cloud Functions o, si la demo no tiene
 * servidor, el mismo recorrido dentro del navegador (demoLocal.ts).
 *
 * Solo la demo puede correr local (ver entrarDemo en sesion.ts). En una
 * tienda real nunca se activa: todo pasa por las Functions (ADR-0010).
 */
type DemoLocal = typeof import('@/lib/demoLocal');

export const CLAVE_LOCAL = 'demoLocal';
const VIDA_MS = 2 * 60 * 60 * 1000;

let local: DemoLocal | null = null;

/** El motor local si está activo; null si se usa el servidor. */
export const motorLocal = (): DemoLocal | null => local;

/** ¿Este navegador ya venía en modo local? Dura 2 horas sin actividad, como la burbuja. */
export function localVigente(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(CLAVE_LOCAL) ?? 0) < VIDA_MS;
  } catch {
    return false;
  }
}

export async function activarLocal(): Promise<DemoLocal> {
  // Se carga solo si hace falta: trae el catálogo de ejemplo
  local ??= await import('@/lib/demoLocal');
  local.empezar(!localVigente());
  return local;
}

/** Llama a una operación de negocio por su nombre. */
export async function llamar<T = unknown>(nombre: string, datos: object = {}): Promise<T> {
  if (local) return (await local.llamar(nombre, datos)) as T;
  const [{ httpsCallable }, { functions }] = await Promise.all([
    import('firebase/functions'),
    import('@/lib/firebase'),
  ]);
  return (await httpsCallable<object, T>(functions, nombre)(datos)).data;
}
