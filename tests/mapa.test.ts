import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import mapa from '../src/datos/mapa.json';

describe('mapa de Costa Rica', () => {
  it('cada camino empieza y termina en su pueblo, dentro de la imagen', () => {
    const pueblos = mapa.pueblos as Record<string, number[]>;
    for (const [id, { desde, hasta, puntos }] of Object.entries(mapa.caminos)) {
      const cerca = (p: number[], q: number[]) => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!);
      expect(cerca(puntos[0]!, pueblos[desde]!), id).toBeLessThan(3);
      expect(cerca(puntos.at(-1)!, pueblos[hasta]!), id).toBeLessThan(3);
      for (const [x, y, rumbo] of puntos) {
        expect(Math.min(x!, y!), id).toBeGreaterThan(0);
        expect(Math.max(x!, y!), id).toBeLessThan(1000);
        expect(rumbo! >= 0 && rumbo! <= 360, id).toBe(true);
      }
    }
  });

  it('tiene sus imágenes', () => {
    for (const n of ['dia', 'dia-mini', 'noche', 'noche-mini', 'moto', 'velero', 'ballena'])
      expect(existsSync(`public/mapa/${n}.webp`), n).toBe(true);
  });
});
