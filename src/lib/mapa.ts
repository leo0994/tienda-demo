/**
 * Mueve las motos por el mapa de Costa Rica del pie. Los caminos vienen de
 * scripts/mapa: puntos a pasos iguales, ya proyectados sobre la imagen, con
 * el rumbo de cada uno. La moto es una tira con 32 direcciones: se muestra
 * la que corresponde al rumbo, así dobla en 3D sin cargar un modelo.
 */
import mapa from '@/datos/mapa.json';
import { Pirotecnia } from '@/lib/ambiente/pirotecnia';
import { definiciones } from '@/temas/registro';
import type { DefinicionTema } from '@/temas/tipos';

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

/** Los fuegos del mapa: salen de los pueblos cuando el tema los pide. */
class Cielo {
  private c: CanvasRenderingContext2D;
  private fuegos: Pirotecnia | null = null;
  private ancho = 0;
  private alto = 0;

  constructor(private lienzo: HTMLCanvasElement) {
    this.c = lienzo.getContext('2d')!;
    const raiz = document.documentElement;
    const vestir = () => {
      const tema: DefinicionTema | undefined = definiciones.find(
        (d) => d.id === raiz.dataset.temporada,
      );
      this.fuegos = tema?.ambiente.cielo === 'fuegos' ? this.encender() : null;
      this.c.clearRect(0, 0, this.ancho, this.alto);
    };
    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 1.5);
      this.ancho = lienzo.clientWidth;
      this.alto = lienzo.clientHeight;
      lienzo.width = this.ancho * dpr;
      lienzo.height = this.alto * dpr;
      this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
      vestir();
    }).observe(lienzo);
    new MutationObserver(vestir).observe(raiz, { attributeFilter: ['data-temporada'] });
  }

  private encender(): Pirotecnia {
    const pueblos = Object.values(mapa.pueblos);
    let y = 0;
    return new Pirotecnia({
      salida: () => {
        // La mitad sale de la capital
        const [px, py] =
          Math.random() < 0.5
            ? mapa.pueblos['san-jose']
            : pueblos[Math.floor(Math.random() * pueblos.length)]!;
        // El lienzo sobresale 8 % a los lados y 14 % arriba del mapa
        y = ((py! / 1000 + 0.14) / 1.18) * this.alto;
        return [((px! / 1000 + 0.08) / 1.16) * this.ancho + (Math.random() - 0.5) * 30, y];
      },
      techo: () => Math.max(this.alto * 0.08, y - this.alto * (0.16 + Math.random() * 0.14)),
      tamano: Math.min(0.72, this.ancho / 1450),
      cada: 0.6,
    });
  }

  pintar(dt: number) {
    if (!this.fuegos) return;
    this.c.clearRect(0, 0, this.ancho, this.alto);
    this.fuegos.pintar(this.c, dt);
  }
}

export function iniciarMapa(caja: HTMLElement): void {
  const motos = [...caja.querySelectorAll<HTMLElement>('[data-moto]')];
  const rutas = [...caja.querySelectorAll<SVGPathElement>('[data-ruta]')];
  const flota = motos.map((el, i) => new Moto(el, rutas[i]!, caja, itinerarios[i]!, 0.6 + i * 1.4));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cielo = new Cielo(caja.querySelector<HTMLCanvasElement>('[data-cielo]')!);

  let visible = false;
  let cuadro = 0;
  let antes = 0;
  const pintar = (ahora: number) => {
    cuadro = requestAnimationFrame(pintar);
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    flota.forEach((m) => m.mover(dt));
    cielo.pintar(dt);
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
