/**
 * El partido de Fútbol, sobre el render del estadio: la ola recorre la
 * gradería, el equipo toca, tira y cae el gol.
 *
 * La gente no se dibuja aquí. Hay dos renders iguales, uno con todos
 * sentados y otro con todos de pie (scripts/escenarios/futbol.py), y este
 * lienzo pinta franjas del segundo sobre el primero. Por dónde pasa la bola
 * y dónde están los focos lo exporta el mismo script, en futbol.json.
 */
import { dibujar } from './formas';
import guia from './futbol.json';

type Punto = [x: number, y: number, tamano: number, suelo: number];
type Tramo = [paso: number, ...Punto[]];

const jugada = (['pase', 'centro', 'tiro', 'cae'] as const).map((n) => {
  const [paso, ...puntos] = guia[n] as unknown as Tramo;
  return { puntos, dura: paso * (puntos.length - 1) };
});
const focos = guia.focos as unknown as Punto[];

// Segundos de cada vuelta
const VUELTA = 17;
const OLA = 5;
const TOQUE = 5.4;
/** El 9 la controla un instante antes de pegarle. */
const PAUSA = [0.25, 0.35, 0, 0] as const;
const GOL =
  TOQUE + jugada.slice(0, 3).reduce((s, j, i) => s + j.dura + (PAUSA[i as 0 | 1 | 2] ?? 0), 0);
const FIN = GOL + 4.6;
const FRANJAS = 64;
/** La gradería dentro de la imagen, de arriba hacia abajo. */
const GRADA = [0.17, 0.655] as const;
/** El pedazo que se ve en el celular (recorte en futbol.py). */
const RECORTE = [0.5, 0.98] as const;
const COLORES = ['#d3202a', '#ffffff', '#2f6fe0', '#ffffff', '#f0b429'];

const suave = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

interface Papel {
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  vida: number;
  color: string;
}
interface Flash {
  x: number;
  y: number;
  vida: number;
}

export class Estadio {
  visible = false;
  private c: CanvasRenderingContext2D;
  private ancho = 0;
  private alto = 0;
  private medidoEn = 0;
  private movil = false;
  private dePie: HTMLImageElement | null = null;
  private activo = false;
  private reloj = 0;
  private papeles: Papel[] = [];
  private flashes: Flash[] = [];

  constructor(readonly lienzo: HTMLCanvasElement) {
    this.c = lienzo.getContext('2d')!;
  }

  vestir() {
    this.activo = document.documentElement.dataset.temporada === 'futbol';
    this.medidoEn = 0;
  }

  private medir() {
    const w = this.lienzo.clientWidth;
    const h = this.lienzo.clientHeight;
    const movil = matchMedia('(max-width: 767px)').matches;
    if (!this.dePie || movil !== this.movil) {
      // Se baja solo cuando el estadio ya está a la vista
      this.dePie = new Image();
      this.dePie.src = `/escenarios/futbol-ola${movil ? '-mini' : ''}.webp`;
      this.movil = movil;
    }
    if (w === this.ancho && h === this.alto) return;
    const dpr = Math.min(devicePixelRatio, 1.5);
    this.ancho = w;
    this.alto = h;
    this.lienzo.width = w * dpr;
    this.lienzo.height = h * dpr;
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** De milésimas de la imagen completa a píxeles del lienzo. */
  private px(x: number) {
    const k = x / 1000;
    return (this.movil ? (k - RECORTE[0]) / (RECORTE[1] - RECORTE[0]) : k) * this.ancho;
  }
  private get escala() {
    return this.movil ? this.ancho / (RECORTE[1] - RECORTE[0]) : this.ancho;
  }

  /** Un pedazo vertical del render con la gente de pie, corrido hacia arriba. */
  private franja(i: number, alfa: number, salto: number, y0: number, y1: number) {
    const img = this.dePie!;
    const { c, ancho, alto } = this;
    const sx = (img.naturalWidth * i) / FRANJAS;
    const sw = img.naturalWidth / FRANJAS;
    const x = Math.floor((ancho * i) / FRANJAS);
    const w = Math.floor((ancho * (i + 1)) / FRANJAS) - x;
    c.globalAlpha = alfa;
    c.drawImage(
      img,
      sx,
      img.naturalHeight * y0,
      sw,
      img.naturalHeight * (y1 - y0),
      x,
      alto * y0 - salto,
      w,
      alto * (y1 - y0),
    );
  }

  private gente(t: number, fiesta: number) {
    if (!this.dePie?.complete || !this.dePie.naturalWidth) return;
    const unidad = this.escala / 1280;
    // La ola entra y sale por fuera del cuadro
    const cresta = -0.25 + (t / OLA) * 1.5;
    for (let i = 0; i < FRANJAS; i++) {
      const u = (i + 0.5) / FRANJAS;
      const d = (u - cresta) / (u > cresta ? 0.08 : 0.17);
      const ola = t < OLA ? suave(1.25 - Math.abs(d)) : 0;
      const alfa = Math.max(ola, fiesta);
      if (alfa < 0.01) continue;
      const brinco = Math.abs(Math.sin(t * 7.5 + Math.floor(i / 3) * 2.1)) * 5 * fiesta;
      this.franja(i, alfa, (ola * 3 + brinco) * unidad, GRADA[0], GRADA[1]);
      // El 9 también celebra: la cancha cambia entera, sin saltos
      if (fiesta > 0.01) this.franja(i, fiesta, 0, GRADA[1], 1);
    }
    this.c.globalAlpha = 1;
  }

  private bola(t: number, reloj: number) {
    let resto = t - TOQUE;
    if (resto < -0.5 || t > FIN) return;
    const { c, alto } = this;
    let p = jugada[0]!.puntos[0]!;
    let rueda = 0;
    for (const [i, j] of jugada.entries()) {
      if (resto <= 0) break;
      const k = Math.min(1, resto / j.dura) * (j.puntos.length - 1);
      const a = Math.min(j.puntos.length - 2, Math.floor(k));
      const [q, s] = [j.puntos[a]!, j.puntos[a + 1]!];
      p = q.map((v, n) => v + (s[n]! - v) * (k - a)) as Punto;
      rueda += (k / j.puntos.length) * (i === 3 ? 1 : 9);
      resto -= j.dura + PAUSA[i as 0 | 1 | 2 | 3];
    }
    const alfa = Math.min(suave((t - TOQUE + 0.5) * 2), suave((FIN - t) * 2));
    const r = Math.max(4, (p[2] / 1000) * this.escala * 0.44);
    const x = this.px(p[0]);
    const aire = (p[3] - p[1]) / 1000;
    c.globalAlpha = alfa * Math.max(0.12, 0.45 - aire * 1.6);
    c.fillStyle = '#03170a';
    c.beginPath();
    c.ellipse(x, (p[3] / 1000) * alto, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.globalAlpha = alfa;
    c.translate(x, (p[1] / 1000) * alto);
    c.rotate(rueda);
    c.scale(r / 12, r / 12);
    dibujar(c, 'balon', reloj);
    c.restore();
  }

  /** Haces de los reflectores, que barren despacio la gradería y la cancha. */
  private luces(reloj: number, fiesta: number) {
    const { c, alto } = this;
    c.save();
    c.globalCompositeOperation = 'lighter';
    focos.forEach(([fx, fy, tam], i) => {
      const x = this.px(fx);
      const y = (fy / 1000) * alto;
      const vaiven = Math.sin(reloj * (0.45 + fiesta * 0.9) + i * 1.7) * 0.34;
      const largo = alto * 0.72;
      const g = c.createLinearGradient(x, y, x + vaiven * largo, y + largo);
      const fuerza = 0.15 + fiesta * 0.1 + 0.03 * Math.sin(reloj * 1.3 + i);
      g.addColorStop(0, `rgb(214 230 255 / ${fuerza})`);
      g.addColorStop(1, 'rgb(214 230 255 / 0)');
      const ancho = (tam / 1000) * this.escala;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - ancho, y);
      c.lineTo(x + ancho, y);
      c.lineTo(x + vaiven * largo + ancho * 3.4, y + largo);
      c.lineTo(x + vaiven * largo - ancho * 3.4, y + largo);
      c.fill();
      // El foco respira
      const halo = ancho * (2.5 + 0.3 * Math.sin(reloj * 2 + i * 2.3));
      const h = c.createRadialGradient(x, y, 0, x, y, halo);
      h.addColorStop(0, 'rgb(226 238 255 / 0.4)');
      h.addColorStop(1, 'rgb(226 238 255 / 0)');
      c.fillStyle = h;
      c.fillRect(x - halo, y - halo, halo * 2, halo * 2);
    });
    c.restore();
  }

  private camaras(dt: number, fiesta: number) {
    const { c, ancho, alto } = this;
    if (Math.random() < dt * (2.5 + fiesta * 16))
      this.flashes.push({
        x: Math.random() * ancho,
        y: alto * (GRADA[0] + 0.06 + Math.random() * 0.4),
        vida: 0,
      });
    c.fillStyle = '#ffffff';
    for (const f of this.flashes) {
      f.vida += dt / 0.28;
      const k = Math.sin(Math.PI * Math.min(1, f.vida));
      const r = (this.escala / 1280) * 13 * k;
      c.globalAlpha = 0.95 * k;
      c.beginPath();
      // Destello de cuatro puntas
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const d = i % 2 ? r * 0.22 : r;
        c.lineTo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d);
      }
      c.fill();
    }
    c.globalAlpha = 1;
    this.flashes = this.flashes.filter((f) => f.vida < 1);
  }

  private papelitos(dt: number, fiesta: number) {
    const { c, ancho, alto } = this;
    const u = this.escala / 1280;
    if (fiesta > 0.5 && this.papeles.length < (this.movil ? 70 : 170))
      for (let i = 0; i < 4; i++)
        this.papeles.push({
          x: Math.random() * ancho,
          y: alto * (0.2 + Math.random() * 0.4),
          vx: (Math.random() - 0.5) * 90 * u,
          vy: -(60 + Math.random() * 110) * u,
          giro: Math.random() * 6,
          vida: 0,
          color: COLORES[Math.floor(Math.random() * COLORES.length)]!,
        });
    for (const p of this.papeles) {
      p.vida += dt;
      // Sale disparado y luego baja planeando
      p.vy += (52 * u - p.vy) * Math.min(1, dt * 1.6);
      p.x += (p.vx + Math.sin(p.vida * 4 + p.giro) * 22 * u) * dt;
      p.y += p.vy * dt;
      c.save();
      c.globalAlpha = Math.min(1, (4 - p.vida) * 1.5);
      c.translate(p.x, p.y);
      c.rotate(p.giro + p.vida * 1.5);
      c.scale(1, Math.cos(p.vida * 7 + p.giro));
      c.fillStyle = p.color;
      c.fillRect(-3.4 * u, -2.2 * u, 6.8 * u, 4.4 * u);
      c.restore();
    }
    this.papeles = this.papeles.filter((p) => p.vida < 4 && p.y < alto);
  }

  /** El grito: las letras caen una por una y brincan con la gente. */
  private grito(t: number) {
    const k = t - GOL - 0.15;
    const texto = this.lienzo.dataset.gol;
    if (!texto || k < 0 || t > FIN) return;
    const { c, ancho, alto } = this;
    const letras = [...texto];
    const tam = Math.min(alto * 0.34, (ancho * 0.8) / (letras.length * 0.5));
    c.save();
    c.font = `800 ${tam}px 'Barlow Condensed', sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.globalAlpha = suave((FIN - t) * 2.5);
    const anchos = letras.map((l) => c.measureText(l).width + tam * 0.03);
    let x = ancho / 2 - anchos.reduce((a, b) => a + b, 0) / 2;
    letras.forEach((l, i) => {
      const e = Math.min(1, Math.max(0, (k - i * 0.06) / 0.4));
      const w = anchos[i]!;
      if (e > 0) {
        // Llega grande, se pasa un poquito y se acomoda
        const s = 1 + (1 - e) ** 2 * 1.6 * Math.cos(e * 5);
        const brinco = e < 1 ? 0 : Math.abs(Math.sin(t * 5 - i * 0.5)) * tam * 0.07;
        c.save();
        c.translate(x + w / 2, alto * 0.42 - brinco);
        c.scale(s, s);
        c.lineWidth = tam * 0.16;
        c.strokeStyle = '#06182c';
        c.strokeText(l, 0, tam * 0.03);
        c.fillStyle = i % 2 ? '#ffd45e' : '#ffffff';
        c.fillText(l, 0, 0);
        c.restore();
      }
      x += w;
    });
    c.restore();
  }

  pintar(ahora: number, dt: number) {
    if (!this.activo) return;
    if (ahora - this.medidoEn > 500) {
      this.medidoEn = ahora;
      this.medir();
    }
    const { c, ancho, alto } = this;
    if (!ancho || !alto) return;
    // El partido solo corre mientras se ve: nadie se pierde el gol
    this.reloj += dt;
    const t = this.reloj % VUELTA;
    const fiesta = Math.min(suave((t - GOL) * 4), suave((FIN - t) * 1.8));
    c.clearRect(0, 0, ancho, alto);
    this.gente(t, fiesta);
    this.bola(t, this.reloj);
    this.luces(this.reloj, fiesta);
    this.camaras(dt, fiesta);
    this.papelitos(dt, fiesta);
    this.grito(t);
  }
}
