/**
 * Mueve las motos por el mapa de Costa Rica del pie. Los caminos vienen de
 * scripts/mapa: puntos a pasos iguales, ya proyectados sobre la imagen, con
 * el rumbo de cada uno. La moto es una tira con 32 direcciones: se muestra
 * la que corresponde al rumbo, así dobla en 3D sin cargar un modelo.
 */
import mapa from '@/datos/mapa.json';

type Camino = keyof typeof mapa.caminos;
interface Tramo {
  camino: Camino;
  /** De regreso: se recorre al revés y sin pedido. */
  vuelta?: boolean;
}

/** Cada moto repite su vuelta. Siempre salen y vuelven a la pulpería. */
const itinerarios: Tramo[][] = [
  [
    { camino: 'limon' },
    { camino: 'limon', vuelta: true },
    { camino: 'fortuna' },
    { camino: 'fortuna', vuelta: true },
    { camino: 'perez-zeledon' },
    { camino: 'golfito' },
    { camino: 'golfito', vuelta: true },
    { camino: 'perez-zeledon', vuelta: true },
  ],
  [
    { camino: 'puntarenas' },
    { camino: 'liberia' },
    { camino: 'tamarindo' },
    { camino: 'tamarindo', vuelta: true },
    { camino: 'liberia', vuelta: true },
    { camino: 'puntarenas', vuelta: true },
  ],
];

/** Milésimas del ancho del mapa por segundo. */
const VELOCIDAD = 88;
const PAUSA = 1.6;

const largo = (puntos: number[][]) =>
  puntos.reduce((n, p, i) => {
    const a = puntos[i - 1];
    return a ? n + Math.hypot(p[0]! - a[0]!, (p[1]! - a[1]!) / mapa.proporcion) : 0;
  }, 0);

class Moto {
  private tramo = 0;
  private avance = 0;
  private espera: number;
  private puntos: number[][] = [];
  private duracion = 1;

  constructor(
    private el: HTMLElement,
    private ruta: SVGPathElement,
    private caja: HTMLElement,
    private itinerario: Tramo[],
    demora: number,
  ) {
    this.espera = demora;
    this.empezar();
  }

  private pin(): HTMLElement | null {
    const { camino, vuelta } = this.itinerario[this.tramo]!;
    return vuelta ? null : this.caja.querySelector(`[data-pin='${mapa.caminos[camino].hasta}']`);
  }

  private empezar() {
    const { camino, vuelta } = this.itinerario[this.tramo]!;
    const { puntos } = mapa.caminos[camino];
    this.puntos = vuelta ? [...puntos].reverse() : puntos;
    this.duracion = largo(puntos) / VELOCIDAD;
    this.avance = 0;
    this.ruta.classList.remove('activa');
    if (!vuelta)
      this.ruta.setAttribute('d', 'M' + puntos.map(([x, y]) => `${x! * 1.5} ${y}`).join('L'));
    this.colocar(0);
  }

  private colocar(k: number) {
    const n = this.puntos.length - 1;
    const i = Math.min(n - 1, Math.floor(k * n));
    const f = k * n - i;
    const [ax, ay, ar] = this.puntos[i]!;
    const [bx, by, br] = this.puntos[i + 1]!;
    // Por el lado corto del círculo: de 350° a 10° son 20°, no 340°
    const giro = ((br! - ar! + 540) % 360) - 180;
    const vuelta = this.itinerario[this.tramo]!.vuelta ? 180 : 0;
    const rumbo = (ar! + giro * f + vuelta + 360) % 360;
    const { direcciones } = mapa;
    const cuadro = Math.round((rumbo / 360) * direcciones) % direcciones;
    this.el.style.left = `${(ax! + (bx! - ax!) * f) / 10}%`;
    this.el.style.top = `${(ay! + (by! - ay!) * f) / 10}%`;
    this.el.style.backgroundPositionX = `${(cuadro / (direcciones - 1)) * 100}%`;
    // Quien está más abajo en el mapa pasa por delante
    this.el.style.zIndex = `${Math.round(ay!)}`;
  }

  mover(dt: number) {
    if (this.espera > 0) {
      this.espera -= dt;
      if (this.espera > 0) return;
      if (this.avance >= 1) {
        // Entregado: a lo que sigue
        this.pin()?.classList.remove('pin--visible', 'pin--listo');
        this.tramo = (this.tramo + 1) % this.itinerario.length;
        this.empezar();
      }
      const pin = this.pin();
      pin?.classList.add('pin--visible');
      this.ruta.classList.toggle('activa', !!pin);
    }
    this.avance = Math.min(1, this.avance + dt / this.duracion);
    // Arranca y frena suave
    const k = this.avance;
    this.colocar(k * k * (3 - 2 * k) * 0.35 + k * 0.65);
    if (this.avance >= 1) {
      const pin = this.pin();
      pin?.classList.add('pin--listo');
      this.ruta.classList.remove('activa');
      this.espera = pin ? PAUSA : 0.5;
    }
  }
}

export function iniciarMapa(caja: HTMLElement): void {
  const motos = [...caja.querySelectorAll<HTMLElement>('[data-moto]')];
  const rutas = [...caja.querySelectorAll<SVGPathElement>('[data-ruta]')];
  const flota = motos.map((el, i) => new Moto(el, rutas[i]!, caja, itinerarios[i]!, 0.6 + i * 1.4));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let visible = false;
  let cuadro = 0;
  let antes = 0;
  const pintar = (ahora: number) => {
    cuadro = requestAnimationFrame(pintar);
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    flota.forEach((m) => m.mover(dt));
  };
  const correr = () => {
    cancelAnimationFrame(cuadro);
    if (!visible || document.visibilityState !== 'visible') return;
    antes = performance.now();
    cuadro = requestAnimationFrame(pintar);
  };
  new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    correr();
  }).observe(caja);
  document.addEventListener('visibilitychange', correr);
}
