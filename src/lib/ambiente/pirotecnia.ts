/**
 * Fuegos artificiales: un cohete sube, estalla y las chispas caen con su
 * estela. Lo usan el fondo de Año Nuevo, el mapa del pie y la celebración
 * de medianoche.
 */
export interface Limites {
  /** De dónde salen los cohetes (x, y), en píxeles del lienzo. */
  salida: () => [number, number];
  /** Altura a la que estallan. */
  techo: () => number;
  /** 1 es el tamaño normal; en el mapa son más chicos. */
  tamano: number;
  /** Segundos entre un cohete y otro. */
  cada: number;
  /** ¿Hay texto aquí? Ahí las chispas se apagan. */
  tapa?: (x: number, y: number) => boolean;
  /** Al estallar, para iluminar lo que haya alrededor. */
  alEstallar?: (x: number, y: number, color: string) => void;
}

interface Chispa {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number;
  dura: number;
  color: string;
  grosor: number;
  /** Cuánto frena el aire: el sauce dorado cae largo, el aro se abre parejo. */
  freno: number;
  titila: boolean;
}
interface Cohete {
  x: number;
  y: number;
  vx: number;
  vy: number;
  techo: number;
  tipo: number;
  color: string;
  otro: string;
}

const TAU = Math.PI * 2;
const COLORES = ['#ffd45e', '#7fb0ff', '#ff7fa6', '#8ff0c8', '#ffffff', '#c79bff', '#ff9a4a'];
const azar = (a: number, b: number) => a + Math.random() * (b - a);
const alguno = () => COLORES[Math.floor(Math.random() * COLORES.length)]!;
const GRAVEDAD = 62;

export class Pirotecnia {
  private cohetes: Cohete[] = [];
  private chispas: Chispa[] = [];
  private espera = 0.2;

  constructor(private l: Limites) {}

  lanzar() {
    const [x, y] = this.l.salida();
    const techo = this.l.techo();
    // La velocidad justa para llegar al techo casi sin impulso
    const vy = -Math.sqrt(Math.max(1, 2 * 170 * this.l.tamano ** 0.5 * (y - techo)));
    this.cohetes.push({
      x,
      y,
      vx: azar(-14, 14) * this.l.tamano,
      vy,
      techo,
      tipo: Math.floor(Math.random() * 4),
      color: alguno(),
      otro: alguno(),
    });
  }

  private estallar(c: Cohete) {
    const k = this.l.tamano;
    const fuerza = azar(120, 185) * k;
    const nueva = (a: number, v: number, extra: Partial<Chispa> = {}) =>
      this.chispas.push({
        x: c.x,
        y: c.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vida: 0,
        dura: azar(1.1, 1.7),
        color: c.color,
        grosor: 2.1 * k ** 0.6,
        freno: 1.9,
        titila: false,
        ...extra,
      });
    const n = Math.round(54 * k ** 0.5);
    if (c.tipo === 0) {
      // Sauce dorado: chispas largas que cuelgan
      for (let i = 0; i < n; i++)
        nueva((TAU / n) * i, fuerza * azar(0.35, 0.9), {
          color: '#ffce62',
          dura: azar(1.9, 2.7),
          freno: 1.5,
          titila: true,
        });
    } else if (c.tipo === 1) {
      // Aro doble
      for (let i = 0; i < n; i++) nueva((TAU / n) * i, fuerza, { freno: 2.1 });
      for (let i = 0; i < n / 2; i++) nueva((TAU / n) * 2 * i, fuerza * 0.5, { color: c.otro });
    } else {
      // Peonía: una esfera llena, vista de frente
      for (let i = 0; i < n; i++)
        nueva(Math.random() * TAU, fuerza * Math.sqrt(Math.random()) * 1.05, {
          color: c.tipo === 3 && i % 3 === 0 ? c.otro : c.color,
          titila: c.tipo === 3,
        });
    }
    this.l.alEstallar?.(c.x, c.y, c.color);
  }

  pintar(c: CanvasRenderingContext2D, dt: number) {
    this.espera -= dt;
    if (this.espera <= 0) {
      this.espera = this.l.cada * azar(0.6, 1.4);
      this.lanzar();
      // De vez en cuando, dos juntos
      if (Math.random() < 0.3) this.lanzar();
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    const freno = 170 * this.l.tamano ** 0.5;
    this.cohetes = this.cohetes.filter((k) => {
      const ax = k.x;
      const ay = k.y;
      k.vy += freno * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.vy > -18 || k.y <= k.techo) {
        this.estallar(k);
        return false;
      }
      if (!this.l.tapa?.(k.x, k.y)) {
        c.globalAlpha = 0.9;
        c.strokeStyle = '#ffe2a0';
        c.lineWidth = 2 * this.l.tamano ** 0.6;
        c.beginPath();
        c.moveTo(ax - k.vx * 0.06, ay - k.vy * 0.06);
        c.lineTo(k.x, k.y);
        c.stroke();
      }
      return true;
    });
    this.chispas = this.chispas.filter((p) => {
      p.vida += dt;
      if (p.vida >= p.dura) return false;
      const f = Math.exp(-p.freno * dt);
      p.vx *= f;
      p.vy = p.vy * f + GRAVEDAD * this.l.tamano * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (this.l.tapa?.(p.x, p.y)) return true;
      const k = p.vida / p.dura;
      let alfa = 1 - k * k;
      if (p.titila && k > 0.45) alfa *= 0.45 + 0.55 * Math.random();
      c.globalAlpha = alfa;
      c.strokeStyle = p.color;
      c.lineWidth = p.grosor * (1 - k * 0.5);
      // La estela: de donde venía a donde está
      c.beginPath();
      c.moveTo(p.x - p.vx * 0.075, p.y - p.vy * 0.075);
      c.lineTo(p.x, p.y);
      c.stroke();
      return true;
    });
    c.restore();
  }
}
