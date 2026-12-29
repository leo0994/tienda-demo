/**
 * Corazones que suben con profundidad, en bucle perfecto: los lejanos son
 * chicos, lentos y borrosos; los cercanos, grandes y nítidos. Se mecen y
 * giran un poco. Su posición es una función del tiempo con vueltas
 * enteras por período (como la nieve), así a los 12 s todo vuelve a estar
 * donde empezó. Al tocar la escena brota un ramillete de corazones (eso
 * va aparte del bucle).
 */
import { azar, type Efecto } from './motor';

interface Opciones {
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
  periodo?: number;
}

interface Corazon {
  x: number;
  y0: number;
  tam: number;
  vueltas: number;
  fase: number;
  vaivenes: number;
  prof: number;
  color: number;
}

interface Ramillete {
  x: number;
  y: number;
  inicio: number;
}

const TAU = Math.PI * 2;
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
  const periodo = o.periodo ?? 12;
  let lista: Corazon[] = [];
  let ramilletes: Ramillete[] = [];
  let sprites: { nitido: HTMLCanvasElement; borroso: HTMLCanvasElement }[] = [];
  let paleta = '';

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map((c) => ({ nitido: sprite(c, false), borroso: sprite(c, true) }));
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      lista = Array.from({ length: n }, () => {
        const prof = Math.random();
        return {
          x: azar(0, l.ancho),
          y0: azar(0, 1),
          tam: 8 + prof * 22,
          // Los cercanos suben más rápido: más vueltas por período
          vueltas: prof > 0.6 ? 2 : 1,
          fase: azar(0, TAU),
          vaivenes: Math.floor(azar(1, 4)),
          prof,
          color: Math.floor(azar(0, 10)),
        };
      }).sort((a, b) => a.prof - b.prof);
      ramilletes = [];
    },
    dibujar(l, _dt, t) {
      const { ctx } = l;
      const f = (t % periodo) / periodo;
      const alto = l.alto + 60;
      for (const c of lista) {
        const y = (1 - ((c.y0 + c.vueltas * f) % 1)) * alto - 30;
        const onda = Math.sin(TAU * c.vaivenes * f + c.fase);
        const x = c.x + onda * 12 * (0.5 + c.prof);
        const s = sprites[c.color % sprites.length]!;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(onda * 0.25);
        ctx.globalAlpha = (0.25 + c.prof * 0.55) * 0.9;
        ctx.drawImage(c.prof < 0.35 ? s.borroso : s.nitido, -c.tam / 2, -c.tam / 2, c.tam, c.tam);
        ctx.restore();
      }

      for (const toque of l.toques.splice(0)) ramilletes.push({ ...toque, inicio: t });
      ramilletes = ramilletes.filter((r) => {
        const a = t - r.inicio;
        if (a > 1.6) return false;
        const avance = (1 - Math.exp(-2.5 * a)) / 2.5;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * TAU;
          const x = r.x + Math.cos(ang) * 110 * avance;
          const y = r.y - Math.sin(ang) * 90 * avance - 30 * a;
          ctx.globalAlpha = Math.min(1, 1.6 - a);
          ctx.drawImage(sprites[i % sprites.length]!.nitido, x - 8, y - 8, 16, 16);
        }
        return true;
      });
      ctx.globalAlpha = 1;
    },
  };
}
