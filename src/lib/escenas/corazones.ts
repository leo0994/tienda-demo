/**
 * Corazones que suben con profundidad: los lejanos son chicos, lentos y
 * borrosos; los cercanos, grandes y nítidos. Se mecen y giran un poco.
 * Al tocar la escena brota un ramillete de corazones desde ese punto.
 */
import { azar, type Efecto, type Lienzo } from './motor';

interface Opciones {
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
}

interface Corazon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tam: number;
  giro: number;
  fase: number;
  prof: number;
  color: number;
  /** Los del ramillete viven poco y se desvanecen. */
  vida: number | null;
}

const CAMINO = new Path2D(
  'M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z',
);

function sprite(color: string, borroso: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  if (borroso) g.filter = 'blur(3px)';
  g.translate(8, 6);
  g.scale(2, 2);
  g.fillStyle = color;
  g.fill(CAMINO);
  return c;
}

export function crearCorazones(o: Opciones): Efecto {
  let lista: Corazon[] = [];
  let sprites: { nitido: HTMLCanvasElement; borroso: HTMLCanvasElement }[] = [];
  let paleta = '';

  const nuevo = (l: Lienzo, abajo: boolean): Corazon => {
    const prof = Math.random();
    return {
      x: azar(0, l.ancho),
      y: abajo ? l.alto + 30 : azar(0, l.alto),
      vx: 0,
      vy: 14 + prof * 30,
      tam: 8 + prof * 22,
      giro: azar(-0.4, 0.4),
      fase: azar(0, 6),
      prof,
      color: Math.floor(azar(0, 10)),
      vida: null,
    };
  };

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map((c) => ({ nitido: sprite(c, false), borroso: sprite(c, true) }));
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      lista = Array.from({ length: n }, () => nuevo(l, false)).sort((a, b) => a.prof - b.prof);
    },
    dibujar(l, dt) {
      const { ctx } = l;
      for (const toque of l.toques.splice(0)) {
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const vel = azar(60, 140);
          lista.push({
            x: toque.x,
            y: toque.y,
            vx: Math.cos(ang) * vel,
            vy: -Math.sin(ang) * vel + 40,
            tam: azar(10, 20),
            giro: azar(-0.5, 0.5),
            fase: 0,
            prof: 1,
            color: i,
            vida: 1.6,
          });
        }
      }
      lista = lista.filter((c) => {
        c.fase += dt;
        if (c.vida !== null) {
          c.vida -= dt;
          if (c.vida <= 0) return false;
          c.vx *= Math.pow(0.2, dt);
          c.vy = c.vy * Math.pow(0.4, dt) + 20 * dt;
        }
        c.x += (c.vx + Math.sin(c.fase * 1.3) * 12 * (0.5 + c.prof)) * dt;
        c.y -= c.vy * dt;
        if (c.vida === null && c.y < -40) Object.assign(c, nuevo(l, true));

        const s = sprites[c.color % sprites.length]!;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.giro + Math.sin(c.fase) * 0.15);
        ctx.globalAlpha = (c.vida !== null ? Math.min(1, c.vida) : 0.25 + c.prof * 0.55) * 0.9;
        ctx.drawImage(c.prof < 0.35 ? s.borroso : s.nitido, -c.tam / 2, -c.tam / 2, c.tam, c.tam);
        ctx.restore();
        return true;
      });
      ctx.globalAlpha = 1;
    },
  };
}
