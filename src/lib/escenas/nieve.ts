/**
 * Nieve con profundidad: varias capas (lejos, medio, cerca) que caen a
 * distinta velocidad y tamaño, con viento que cambia de a poco y copos
 * que se apartan del mouse. Los copos cercanos son cristales de 6 brazos.
 *
 * Para que sea liviano, cada tipo de copo se dibuja una sola vez en un
 * canvas pequeño (sprite) y luego solo se copia.
 */
import { azar, type Efecto, type Lienzo } from './motor';

export interface CapaNieve {
  /** Copos por cada 10 000 px² de banner. */
  densidad: number;
  tamano: [number, number];
  velocidad: [number, number];
  opacidad: number;
  /** Cristal de 6 brazos en vez de punto difuso. */
  cristal?: boolean;
  /** Cuánto lo empuja el viento (los cercanos, más). */
  viento: number;
}

interface Copo {
  x: number;
  y: number;
  r: number;
  vy: number;
  fase: number;
  amp: number;
  giro: number;
  vgiro: number;
  capa: number;
}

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

export function crearNieve(capas: CapaNieve[]): Efecto {
  let copos: Copo[] = [];
  let sprites: { punto: HTMLCanvasElement; cristal: HTMLCanvasElement } | null = null;
  let colorActual = '';

  function nuevo(l: Lienzo, capa: number, arriba: boolean): Copo {
    const c = capas[capa]!;
    return {
      x: azar(-20, l.ancho + 20),
      y: arriba ? azar(-40, -10) : azar(0, l.alto),
      r: azar(...c.tamano),
      vy: azar(...c.velocidad),
      fase: azar(0, Math.PI * 2),
      amp: azar(8, 26),
      giro: azar(0, Math.PI),
      vgiro: azar(-0.8, 0.8),
      capa,
    };
  }

  return {
    preparar(l) {
      const color = l.oscuro ? '#ffffff' : '#9fb6c6';
      if (color !== colorActual) {
        sprites = { punto: sprite(false, color), cristal: sprite(true, color) };
        colorActual = color;
      }
      copos = [];
      const area = (l.ancho * l.alto) / 10_000;
      capas.forEach((c, i) => {
        for (let n = 0; n < Math.round(c.densidad * area); n++) copos.push(nuevo(l, i, false));
      });
    },
    dibujar(l, dt, t) {
      if (!sprites) return;
      // Viento suave que cambia solo: dos ondas lentas sumadas
      const viento = Math.sin(t * 0.23) * 18 + Math.sin(t * 0.071 + 1) * 12;
      const { ctx } = l;
      for (const f of copos) {
        const c = capas[f.capa]!;
        f.y += f.vy * dt;
        f.fase += dt * 0.9;
        f.giro += f.vgiro * dt;
        f.x += (viento * c.viento + Math.cos(f.fase) * f.amp * 0.6) * dt;
        // El mouse aparta los copos cercanos
        if (l.puntero && c.viento > 0.8) {
          const dx = f.x - l.puntero.x;
          const dy = f.y - l.puntero.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 9000) {
            const fuerza = (1 - d2 / 9000) * 160 * dt;
            const d = Math.sqrt(d2) || 1;
            f.x += (dx / d) * fuerza;
            f.y += (dy / d) * fuerza * 0.5;
          }
        }
        if (f.y > l.alto + 20 || f.x < -40 || f.x > l.ancho + 40)
          Object.assign(f, nuevo(l, f.capa, true));

        const tam = f.r * 2;
        ctx.globalAlpha = c.opacidad;
        if (c.cristal) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.giro);
          ctx.drawImage(sprites.cristal, -f.r, -f.r, tam, tam);
          ctx.restore();
        } else {
          ctx.drawImage(sprites.punto, f.x - f.r, f.y - f.r, tam, tam);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
