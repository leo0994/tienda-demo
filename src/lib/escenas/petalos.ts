/**
 * Pétalos que caen dando vueltas. Cada pétalo gira sobre sí mismo y se
 * "voltea" (se achica en un eje y vuelve a crecer), como un pétalo real
 * que planea. Al tocar la escena se suelta un puñado de pétalos.
 */
import { azar, type Efecto, type Lienzo } from './motor';

interface Opciones {
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
}

interface Petalo {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tam: number;
  giro: number;
  vgiro: number;
  volteo: number;
  fase: number;
  color: number;
  vida: number | null;
}

function sprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 56;
  const g = c.getContext('2d')!;
  // Forma de pétalo: gota redondeada con una vena clara al centro
  const rg = g.createLinearGradient(0, 0, 40, 56);
  rg.addColorStop(0, color);
  rg.addColorStop(1, color + 'aa');
  g.fillStyle = rg;
  g.beginPath();
  g.moveTo(20, 54);
  g.bezierCurveTo(-4, 34, 4, 4, 20, 2);
  g.bezierCurveTo(36, 4, 44, 34, 20, 54);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(20, 50);
  g.quadraticCurveTo(18, 28, 20, 8);
  g.stroke();
  return c;
}

export function crearPetalos(o: Opciones): Efecto {
  let lista: Petalo[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let paleta = '';

  const nuevo = (l: Lienzo, arriba: boolean): Petalo => ({
    x: azar(-20, l.ancho),
    y: arriba ? azar(-60, -20) : azar(0, l.alto),
    vx: 0,
    vy: azar(18, 40),
    tam: azar(10, 20),
    giro: azar(0, Math.PI * 2),
    vgiro: azar(-1.4, 1.4),
    volteo: azar(0, Math.PI * 2),
    fase: azar(0, 6),
    color: Math.floor(azar(0, 10)),
    vida: null,
  });

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map(sprite);
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      lista = Array.from({ length: n }, () => nuevo(l, false));
    },
    dibujar(l, dt, t) {
      const { ctx } = l;
      for (const toque of l.toques.splice(0)) {
        for (let i = 0; i < 14; i++) {
          const p = nuevo(l, false);
          const ang = azar(0, Math.PI * 2);
          Object.assign(p, {
            x: toque.x,
            y: toque.y,
            vx: Math.cos(ang) * azar(40, 120),
            vy: Math.sin(ang) * azar(20, 80) - 30,
            vida: 3,
          });
          lista.push(p);
        }
      }
      const brisa = Math.sin(t * 0.3) * 16 + 10;
      lista = lista.filter((p) => {
        p.fase += dt;
        p.giro += p.vgiro * dt;
        p.volteo += dt * 2.4;
        if (p.vida !== null) {
          p.vida -= dt;
          if (p.vida <= 0) return false;
          p.vx *= Math.pow(0.3, dt);
          p.vy = p.vy * Math.pow(0.5, dt) + 30 * dt;
        }
        p.x += (p.vx + brisa + Math.sin(p.fase * 1.1) * 22) * dt;
        p.y += p.vy * dt;
        if (p.vida === null && (p.y > l.alto + 30 || p.x > l.ancho + 40))
          Object.assign(p, nuevo(l, true));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.giro);
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.volteo)));
        ctx.globalAlpha = p.vida !== null ? Math.min(1, p.vida) : 0.9;
        ctx.drawImage(
          sprites[p.color % sprites.length]!,
          -p.tam / 2,
          -p.tam * 0.7,
          p.tam,
          p.tam * 1.4,
        );
        ctx.restore();
        return true;
      });
      ctx.globalAlpha = 1;
    },
  };
}
