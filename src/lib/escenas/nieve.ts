/**
 * Nieve con profundidad, en bucle perfecto.
 *
 * Varias capas (lejos, medio, cerca) caen a distinta velocidad y tamaño;
 * los copos cercanos son cristales de 6 brazos y se apartan del mouse.
 *
 * Bucle perfecto: la posición de cada copo es una FUNCIÓN DEL TIEMPO, no
 * algo que se va sumando cuadro a cuadro. Cada copo cae un número entero
 * de veces la altura en un período (por ejemplo 12 s) y su vaivén, su
 * giro y el viento también completan vueltas enteras en ese período. Así,
 * en t = 12 s la nieve está exactamente igual que en t = 0, como un video
 * que se repite sin que se note el corte.
 *
 * Cada tipo de copo se dibuja una sola vez en un canvas pequeño (sprite)
 * y luego solo se copia: así es liviano.
 */
import { azar, type Efecto } from './motor';

export interface CapaNieve {
  /** Copos por cada 10 000 px² de escena. */
  densidad: number;
  tamano: [number, number];
  /** Cuántas veces cae la altura completa en un período (enteros). */
  vueltas: [number, number];
  opacidad: number;
  /** Cristal de 6 brazos en vez de punto difuso. */
  cristal?: boolean;
  /** Cuánto lo empuja el viento (los cercanos, más). */
  viento: number;
}

interface Copo {
  x: number;
  y0: number;
  r: number;
  vueltas: number;
  fase: number;
  vaivenes: number;
  amp: number;
  giros: number;
  capa: number;
  /** Desplazamiento por el mouse; vuelve a 0 solo. */
  ox: number;
  oy: number;
}

const TAU = Math.PI * 2;

function sprite(cristal: boolean, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const s = 64;
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  if (cristal) {
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineWidth = 3;
    g.translate(s / 2, s / 2);
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -26);
      g.moveTo(0, -14);
      g.lineTo(-7, -20);
      g.moveTo(0, -14);
      g.lineTo(7, -20);
      g.stroke();
    }
  } else {
    const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    rg.addColorStop(0, color);
    rg.addColorStop(0.45, color);
    rg.addColorStop(1, 'transparent');
    g.fillStyle = rg;
    g.fillRect(0, 0, s, s);
  }
  return c;
}

/** Entero al azar entre a y b, incluidos. */
const entero = (a: number, b: number) => Math.floor(azar(a, b + 1));

export function crearNieve(capas: CapaNieve[], periodo = 12): Efecto {
  let copos: Copo[] = [];
  let sprites: { punto: HTMLCanvasElement; cristal: HTMLCanvasElement } | null = null;
  let colorActual = '';

  return {
    preparar(l) {
      const color = l.oscuro ? '#ffffff' : '#9fb6c6';
      if (color !== colorActual) {
        sprites = { punto: sprite(false, color), cristal: sprite(true, color) };
        colorActual = color;
      }
      copos = [];
      const area = (l.ancho * l.alto) / 10_000;
      capas.forEach((c, capa) => {
        for (let n = 0; n < Math.round(c.densidad * area); n++) {
          copos.push({
            x: azar(0, l.ancho),
            y0: azar(0, 1),
            r: azar(...c.tamano),
            vueltas: entero(...c.vueltas),
            fase: azar(0, TAU),
            vaivenes: entero(1, 3),
            amp: azar(6, 18) * (0.5 + c.viento),
            giros: entero(-2, 2),
            capa,
            ox: 0,
            oy: 0,
          });
        }
      });
    },
    dibujar(l, dt, t) {
      if (!sprites) return;
      const { ctx } = l;
      // Fracción del período: va de 0 a 1 y vuelve a empezar
      const f = (t % periodo) / periodo;
      // Viento: una onda que da una vuelta entera por período
      const viento = Math.sin(TAU * f) * 22;
      const alto = l.alto + 40;
      const suelta = Math.pow(0.04, dt);
      for (const c of copos) {
        const capa = capas[c.capa]!;
        // Cae "vueltas" alturas completas por período: por eso cierra el bucle
        const y = ((c.y0 + c.vueltas * f) % 1) * alto - 20 + c.oy;
        const x =
          c.x + viento * capa.viento + Math.sin(TAU * c.vaivenes * f + c.fase) * c.amp + c.ox;

        // El mouse aparta los copos cercanos; luego vuelven solos
        if (l.puntero && capa.viento > 0.8) {
          const dx = x - l.puntero.x;
          const dy = y - l.puntero.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 9000) {
            const fuerza = (1 - d2 / 9000) * 160 * dt;
            const d = Math.sqrt(d2) || 1;
            c.ox += (dx / d) * fuerza;
            c.oy += (dy / d) * fuerza * 0.5;
          }
        }
        c.ox *= suelta;
        c.oy *= suelta;

        const tam = c.r * 2;
        ctx.globalAlpha = capa.opacidad;
        if (capa.cristal) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(c.fase + TAU * c.giros * f);
          ctx.drawImage(sprites.cristal, -c.r, -c.r, tam, tam);
          ctx.restore();
        } else {
          ctx.drawImage(sprites.punto, x - c.r, y - c.r, tam, tam);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
