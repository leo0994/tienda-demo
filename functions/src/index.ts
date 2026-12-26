/**
 * Cloud Functions de la tienda.
 * Regla de oro: toda operación con reglas de negocio vive aquí,
 * nunca en el navegador (ver docs/adr/0001-astro-y-firebase.md).
 */
import { setGlobalOptions } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';

setGlobalOptions({ region: 'us-central1', maxInstances: 2 });

/** Comprobación de que las Functions están vivas. */
export const salud = onRequest((_req, res) => {
  res.json({ ok: true, servicio: 'tienda-demo', hora: new Date().toISOString() });
});
