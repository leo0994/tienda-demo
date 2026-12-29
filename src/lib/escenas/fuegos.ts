/**
 * Fuegos artificiales en bucle perfecto.
 *
 * En vez de ir lanzando cohetes al azar, se arma un "programa" fijo: en
 * cada período (12 s) salen N cohetes a horas, posiciones y colores
 * fijos. Cada cuadro se dibuja como una función del tiempo: para cada
 * cohete se calcula su edad (cuánto hace que salió, contando en círculo
 * dentro del período) y con eso dónde está cada chispa. Así, a los 12 s
 * el cielo queda igual que al inicio.
 *
 * Física con fórmulas cerradas (sin sumar cuadro a cuadro): la chispa
 * sale con velocidad v, el aire la frena (exponencial) y la gravedad la
 * jala hacia abajo.
 *
 * Al tocar la escena, sube además un cohete hacia ese punto (ese sí va
 * aparte del bucle, porque depende del visitante).
 */
import { azar, type Efecto, type Lienzo } from './motor';

interface Opciones {
  colores: { oscuro: string[]; claro: string[] };
  /** Cohetes por período. */
  cantidad: number;
  /** Zona horizontal donde suben (0 a 1 del ancho). */
  zona: [number, number];
  periodo?: number;
}

interface Programa {
  sale: number;
  x: number;
  metaY: number;
  color: number;
  segundo: number;
  forma: 'esfera' | 'anillo' | 'sauce';
  chispas: { ang: number; vel: number; tam: number; segundo: boolean }[];
}

const GRAVEDAD = 70;
const SUBIDA = 0.9;
const FRENO = 1.05;
const TAU = Math.PI * 2;

function crearPrograma(o: Opciones, periodo: number): Programa[] {
  return Array.from({ length: o.cantidad }, (_, i) => {
    const r = Math.random();
    const forma = r < 0.33 ? 'anillo' : r > 0.82 ? 'sauce' : 'esfera';
    const n = forma === 'anillo' ? 70 : 90;
    return {
      sale: (i / o.cantidad) * periodo + azar(-0.2, 0.2),
      x: azar(...o.zona),
      metaY: azar(0.14, 0.4),
      color: Math.floor(azar(0, 10)),
      segundo: Math.floor(azar(0, 10)),
      forma,
      chispas: Array.from({ length: n }, (_, k) => ({
        ang: (k / n) * TAU + azar(-0.05, 0.05),
        vel: forma === 'anillo' ? 150 : azar(40, 200),
        tam: forma === 'sauce' ? 3 : azar(2.5, 4),
        segundo: k % 3 === 0,
      })),
    };
  });
}

export function crearFuegos(o: Opciones): Efecto {
  const periodo = o.periodo ?? 12;
  let programa: Programa[] = [];
  const sprites = new Map<string, HTMLCanvasElement>();
  // Cohetes que el visitante lanzó tocando (fuera del bucle)
  let extras: { inicio: number; p: Programa }[] = [];

  function sprite(color: string) {
    let c = sprites.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, '#ffffff');
    rg.addColorStop(0.2, color);
    rg.addColorStop(1, color + '00');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
    sprites.set(color, c);
    return c;
  }

  /** Dibuja un cohete de cierta edad (segundos desde que salió). */
  function dibujarCohete(l: Lienzo, p: Programa, edad: number) {
    const { ctx } = l;
    const colores = l.oscuro ? o.colores.oscuro : o.colores.claro;
    const color = colores[p.color % colores.length]!;
    const segundo = colores[p.segundo % colores.length]!;
    const x0 = p.x * l.ancho;
    const yMeta = p.metaY * l.alto;
    if (edad < SUBIDA) {
      // Subida que se frena al llegar, con una estela de puntos
      const k = edad / SUBIDA;
      for (let s = 0; s < 8; s++) {
        const ks = Math.max(0, k - s * 0.025);
        const y = l.alto + 10 - (l.alto + 10 - yMeta) * (1 - (1 - ks) ** 2);
        ctx.globalAlpha = (1 - s / 8) * 0.8;
        ctx.drawImage(sprite('#ffd36b'), x0 - 4, y - 4, 8, 8);
      }
      return;
    }
    const a = edad - SUBIDA;
    const vida = p.forma === 'sauce' ? 2.6 : 1.5;
    if (a > vida) return;
    // Distancia recorrida con freno exponencial: v · (1 − e^(−k·a)) / k
    const avance = (1 - Math.exp(-FRENO * a)) / FRENO;
    const caida = 0.3 * GRAVEDAD * (p.forma === 'sauce' ? 0.5 : 1) * a * a;
    const resto = 1 - a / vida;
    for (const c of p.chispas) {
      const x = x0 + Math.cos(c.ang) * c.vel * avance;
      const y = yMeta + Math.sin(c.ang) * c.vel * avance + caida;
      // Al final titilan (crepitan), con un patrón fijo para que el bucle cierre
      const titila = resto < 0.3 ? (Math.sin(c.ang * 37 + a * 40) > -0.2 ? 1 : 0.2) : 1;
      ctx.globalAlpha = Math.min(1, resto * 3) * titila;
      const s = c.tam * 2.4;
      const tono = p.forma === 'sauce' ? '#ffd36b' : c.segundo ? segundo : color;
      ctx.drawImage(sprite(tono), x - s / 2, y - s / 2, s, s);
    }
  }

  return {
    preparar() {
      if (!programa.length) programa = crearPrograma(o, periodo);
      extras = [];
    },
    dibujar(l, _dt, t) {
      const { ctx } = l;
      ctx.globalCompositeOperation = l.oscuro ? 'lighter' : 'source-over';
      for (const p of programa) {
        // Edad "en círculo": si salió al final del período anterior, sigue viva
        const edad = (((t - p.sale) % periodo) + periodo) % periodo;
        dibujarCohete(l, p, edad);
      }
      for (const toque of l.toques.splice(0)) {
        const [p] = crearPrograma({ ...o, cantidad: 1 }, periodo);
        p!.x = toque.x / l.ancho;
        p!.metaY = toque.y / l.alto;
        extras.push({ inicio: t, p: p! });
      }
      extras = extras.filter(({ inicio, p }) => {
        const edad = t - inicio;
        dibujarCohete(l, p, edad);
        return edad < SUBIDA + 3;
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
