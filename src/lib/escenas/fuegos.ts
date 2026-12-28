/**
 * Fuegos artificiales. Cada tanto sube un cohete con su estela y explota
 * en una de tres formas: esfera, anillo o sauce (chispas doradas que caen
 * despacio). Al tocar la escena, sube un cohete hacia ese punto.
 *
 * Física sencilla: cada chispa tiene velocidad, la gravedad la jala hacia
 * abajo y el aire la frena un poco en cada cuadro.
 */
import { azar, type Efecto, type Lienzo } from './motor';

interface Opciones {
  colores: { oscuro: string[]; claro: string[] };
  /** Segundos entre cohetes automáticos. */
  cada: [number, number];
  /** Zona horizontal donde suben (0 a 1 del ancho). */
  zona: [number, number];
}

interface Cohete {
  x: number;
  y: number;
  vx: number;
  vy: number;
  metaY: number;
  color: string;
  estela: { x: number; y: number }[];
}

interface Chispa {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number;
  total: number;
  color: string;
  tam: number;
  sauce: boolean;
}

const GRAVEDAD = 70;

export function crearFuegos(o: Opciones): Efecto {
  let cohetes: Cohete[] = [];
  let chispas: Chispa[] = [];
  let espera = 0.6;
  const sprites = new Map<string, HTMLCanvasElement>();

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

  const paleta = (l: Lienzo) => (l.oscuro ? o.colores.oscuro : o.colores.claro);

  function lanzar(l: Lienzo, x?: number, y?: number) {
    const desdeX = x ?? azar(o.zona[0], o.zona[1]) * l.ancho;
    const metaY = y ?? azar(0.12, 0.38) * l.alto;
    const colores = paleta(l);
    cohetes.push({
      x: desdeX + azar(-30, 30),
      y: l.alto + 10,
      vx: azar(-12, 12),
      vy: -Math.sqrt(2 * GRAVEDAD * 2.2 * (l.alto - metaY)) - 40,
      metaY,
      color: colores[Math.floor(azar(0, colores.length))]!,
      estela: [],
    });
  }

  function explotar(c: Cohete, l: Lienzo) {
    const forma = Math.random();
    const colores = paleta(l);
    const n = forma < 0.33 ? 80 : 110;
    const sauce = forma > 0.82;
    const segundo = colores[Math.floor(azar(0, colores.length))]!;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + azar(-0.05, 0.05);
      // Anillo: todas a la misma velocidad; esfera: velocidades variadas
      const vel = forma < 0.33 ? 150 : azar(40, 200);
      const total = sauce ? azar(2, 2.8) : azar(1, 1.6);
      chispas.push({
        x: c.x,
        y: c.y,
        vx: Math.cos(ang) * vel,
        vy: Math.sin(ang) * vel,
        vida: total,
        total,
        color: sauce ? '#ffd36b' : i % 3 === 0 ? segundo : c.color,
        tam: sauce ? 3 : azar(2.5, 4),
        sauce,
      });
    }
  }

  return {
    preparar() {
      cohetes = [];
      chispas = [];
    },
    dibujar(l, dt) {
      const { ctx } = l;
      if (dt === 0) {
        // Cuadro quieto (reducir movimiento): una explosión congelada
        if (!chispas.length) {
          lanzar(l, l.ancho * 0.72, l.alto * 0.3);
          const c = cohetes.pop()!;
          c.y = l.alto * 0.3;
          explotar(c, l);
          for (const p of chispas) {
            p.x += p.vx * 0.5;
            p.y += p.vy * 0.5;
          }
        }
      } else {
        espera -= dt;
        if (espera <= 0) {
          lanzar(l);
          espera = azar(...o.cada);
        }
        for (const toque of l.toques.splice(0)) lanzar(l, toque.x, toque.y);
      }

      ctx.globalCompositeOperation = l.oscuro ? 'lighter' : 'source-over';

      // Cohetes y su estela
      cohetes = cohetes.filter((c) => {
        c.estela.push({ x: c.x, y: c.y });
        if (c.estela.length > 10) c.estela.shift();
        c.vy += GRAVEDAD * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.estela.forEach((p, i) => {
          ctx.globalAlpha = (i / c.estela.length) * 0.8;
          ctx.drawImage(sprite('#ffd36b'), p.x - 4, p.y - 4, 8, 8);
        });
        if (c.y <= c.metaY || c.vy >= 0) {
          explotar(c, l);
          return false;
        }
        return true;
      });

      // Chispas
      const freno = Math.pow(0.35, dt);
      chispas = chispas.filter((p) => {
        p.vida -= dt;
        if (p.vida <= 0) return false;
        p.vx *= freno;
        p.vy = p.vy * freno + GRAVEDAD * (p.sauce ? 0.5 : 1) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = p.vida / p.total;
        // Al final titilan (crepitan)
        ctx.globalAlpha = k < 0.3 ? k * 3 * (Math.random() > 0.3 ? 1 : 0.2) : 1;
        const s = p.tam * 2.4;
        ctx.drawImage(sprite(p.color), p.x - s / 2, p.y - s / 2, s, s);
        return true;
      });

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
