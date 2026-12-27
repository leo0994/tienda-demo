/**
 * Empaqueta las Functions en un solo archivo con esbuild.
 * Así pueden usar el mismo código que el sitio (modelo de datos y datos
 * de ejemplo en ../src) sin copiarlo. TypeScript solo revisa tipos.
 */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

await build({
  entryPoints: ['src/index.ts'],
  outfile: 'lib/index.js',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  // Las dependencias se instalan en la nube; no se empaquetan.
  packages: 'external',
  alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) },
  logLevel: 'info',
});
