/**
 * Luces que flotan: brasas, luciérnagas o almas. Suben despacio, se mecen
 * y titilan; algunas se acercan al mouse como si les diera curiosidad.
 * Sirve para Halloween (almas naranjas) y el Día del Padre (polvo dorado).
 *
 * Bucle perfecto, igual que la nieve: la posición y el brillo de cada luz
 * son funciones del tiempo que completan vueltas enteras en el período.
 * La curiosidad por el mouse se suma aparte y se apaga sola.
 */
import { azar, type Efecto } from './motor';

interface Opciones {
  /** Luces por cada 10 000 px². */
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
  tamano: [number, number];
  /** Cuántas veces cruza la altura por período (enteros; 0 = flotan en su lugar). */
  vueltas: [number, number];
  /** Se acercan al puntero. */
  curiosas?: boolean;
  periodo?: number;
}

interface Luz {
  x: number;
  y0: number;
  r: number;
  vueltas: number;
  fase: number;
  vaivenes: number;
  titileos: number;
  color: number;
  ox: number;
  oy: number;
}

const TAU = Math.PI * 2;
const entero = (a: number, b: number) => Math.floor(azar(a, b + 1));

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
  const periodo = o.periodo ?? 12;
  let luces: Luz[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let paleta = '';

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map(brillo);
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      luces = Array.from({ length: n }, () => ({
        x: azar(0, l.ancho),
        y0: azar(0, 1),
        r: azar(...o.tamano),
        vueltas: entero(...o.vueltas),
        fase: azar(0, TAU),
        vaivenes: entero(1, 3),
        titileos: entero(3, 7),
        color: Math.floor(azar(0, 100)),
        ox: 0,
        oy: 0,
      }));
    },
    dibujar(l, dt, t) {
      const { ctx } = l;
      const f = (t % periodo) / periodo;
      const alto = l.alto + 40;
      const suelta = Math.pow(0.15, dt);
      ctx.globalCompositeOperation = l.oscuro ? 'lighter' : 'source-over';
      for (const p of luces) {
        // Suben: la fracción baja con el tiempo y da la vuelta entera
        const y = (1 - ((p.y0 + p.vueltas * f) % 1)) * alto - 20 + p.oy;
        const x = p.x + Math.sin(TAU * p.vaivenes * f + p.fase) * 16 + p.ox;
        if (o.curiosas && l.puntero) {
          const dx = l.puntero.x - x;
          const dy = l.puntero.y - y;
          if (dx * dx + dy * dy < 30_000) {
            p.ox += dx * 0.6 * dt;
            p.oy += dy * 0.6 * dt;
          }
        }
        p.ox *= suelta;
        p.oy *= suelta;
        // Titilar: cada luz con su propio ritmo (entero por período)
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(TAU * p.titileos * f + p.fase));
        const s = p.r * 6;
        ctx.drawImage(sprites[p.color % sprites.length]!, x - s / 2, y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
