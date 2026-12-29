/**
 * Pétalos que caen dando vueltas, en bucle perfecto. Cada pétalo gira
 * sobre sí mismo y se "voltea" (se achica en un eje y vuelve a crecer),
 * como un pétalo real que planea. Todo es función del tiempo con vueltas
 * enteras por período, así a los 12 s quedan igual que al inicio. Al
 * tocar la escena se suelta un puñado (eso va aparte del bucle).
 */
import { azar, type Efecto } from './motor';

interface Opciones {
  densidad: number;
  colores: { oscuro: string[]; claro: string[] };
  periodo?: number;
}

interface Petalo {
  x: number;
  y0: number;
  tam: number;
  giros: number;
  volteos: number;
  vaivenes: number;
  fase: number;
  color: number;
}

interface Punado {
  x: number;
  y: number;
  inicio: number;
  angulos: number[];
}

const TAU = Math.PI * 2;
const entero = (a: number, b: number) => Math.floor(azar(a, b + 1));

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
  const periodo = o.periodo ?? 12;
  let lista: Petalo[] = [];
  let punados: Punado[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let paleta = '';

  function dibujarPetalo(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    giro: number,
    volteo: number,
    tam: number,
    color: number,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(volteo)));
    ctx.drawImage(sprites[color % sprites.length]!, -tam / 2, -tam * 0.7, tam, tam * 1.4);
    ctx.restore();
  }

  return {
    preparar(l) {
      const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
      if (colores.join() !== paleta) {
        sprites = colores.map(sprite);
        paleta = colores.join();
      }
      const n = Math.round(((l.ancho * l.alto) / 10_000) * o.densidad);
      lista = Array.from({ length: n }, () => ({
        x: azar(0, l.ancho),
        y0: azar(0, 1),
        tam: azar(10, 20),
        giros: entero(1, 2) * (Math.random() < 0.5 ? -1 : 1),
        volteos: entero(3, 5),
        vaivenes: entero(1, 3),
        fase: azar(0, TAU),
        color: Math.floor(azar(0, 10)),
      }));
      punados = [];
    },
    dibujar(l, _dt, t) {
      const { ctx } = l;
      const f = (t % periodo) / periodo;
      const alto = l.alto + 60;
      // Brisa que va y viene, una vuelta por período
      const brisa = Math.sin(TAU * f) * 30;
      ctx.globalAlpha = 0.9;
      for (const p of lista) {
        const y = ((p.y0 + f) % 1) * alto - 30;
        const x = p.x + brisa + Math.sin(TAU * p.vaivenes * f + p.fase) * 22;
        const giro = p.fase + TAU * p.giros * f;
        dibujarPetalo(ctx, x, y, giro, TAU * p.volteos * f + p.fase, p.tam, p.color);
      }

      for (const toque of l.toques.splice(0))
        punados.push({
          ...toque,
          inicio: t,
          angulos: Array.from({ length: 14 }, () => azar(0, TAU)),
        });
      punados = punados.filter((pu) => {
        const a = t - pu.inicio;
        if (a > 3) return false;
        const avance = (1 - Math.exp(-1.2 * a)) / 1.2;
        ctx.globalAlpha = Math.min(1, 3 - a);
        pu.angulos.forEach((ang, i) => {
          const x = pu.x + Math.cos(ang) * 90 * avance;
          const y = pu.y + Math.sin(ang) * 50 * avance - 20 * avance + 12 * a * a;
          dibujarPetalo(ctx, x, y, ang + a * 2, a * 3 + i, 14, i);
        });
        return true;
      });
      ctx.globalAlpha = 1;
    },
  };
}
