/**
 * Luces que flotan: brasas, luciérnagas o almas. Suben despacio, se mecen
 * y titilan; algunas se acercan al mouse como si les diera curiosidad.
 * Sirve para Halloween (almas naranjas) y para otros temas cambiando los
 * colores.
 */
import { azar, type Efecto, type Lienzo } from './motor';

interface Opciones {
  /** Luces por cada 10 000 px². */
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
  tamano: [number, number];
  /** Velocidad de subida en px/s (negativo baja). */
  subida: [number, number];
  /** Se acercan al puntero. */
  curiosas?: boolean;
}

interface Luz {
  x: number;
  y: number;
  r: number;
  vy: number;
  fase: number;
  vida: number;
  color: number;
}

function brillo(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, '#ffffff');
  rg.addColorStop(0.15, color);
  rg.addColorStop(0.4, color + '88');
  rg.addColorStop(1, color + '00');
  g.fillStyle = rg;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function crearLuciernagas(o: Opciones): Efecto {
  let luces: Luz[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let paleta = '';

  const nueva = (l: Lienzo, abajo: boolean): Luz => ({
    x: azar(0, l.ancho),
    y: abajo ? l.alto + azar(5, 30) : azar(0, l.alto),
    r: azar(...o.tamano),
    vy: azar(...o.subida),
    fase: azar(0, Math.PI * 2),
    vida: azar(0, 1),
    color: Math.floor(azar(0, 100)),
  });

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map(brillo);
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      luces = Array.from({ length: n }, () => nueva(l, false));
    },
    dibujar(l, dt, t) {
      const { ctx } = l;
      ctx.globalCompositeOperation = l.oscuro ? 'lighter' : 'source-over';
      for (const p of luces) {
        p.fase += dt;
        p.y -= p.vy * dt;
        p.x += Math.sin(p.fase * 0.8) * 14 * dt;
        if (o.curiosas && l.puntero) {
          const dx = l.puntero.x - p.x;
          const dy = l.puntero.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 30_000) {
            p.x += dx * 0.6 * dt;
            p.y += dy * 0.6 * dt;
          }
        }
        if (p.y < -30 || p.y > l.alto + 40) Object.assign(p, nueva(l, p.vy > 0));
        // Titilar: cada luz tiene su propio ritmo
        const a = 0.35 + 0.65 * Math.abs(Math.sin(p.fase * 1.7 + p.vida * 6 + t * 0.2));
        ctx.globalAlpha = a;
        const s = p.r * 6;
        ctx.drawImage(sprites[p.color % sprites.length]!, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
