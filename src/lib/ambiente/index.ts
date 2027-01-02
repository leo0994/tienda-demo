/**
 * La vida de la tienda: cada parte de la página se mueve a su manera y con
 * el elenco del tema activo (ver Ambiente en src/temas/tipos.ts).
 *
 * Cada <canvas data-ambiente="modo"> va detrás del contenido de su parte:
 *  - guirnalda: cuelga de una cuerda y se mece
 *  - productos: vuela por detrás y se asoma por encima de las tarjetas
 *  - ofertas:   salta en puñados desde las orillas y hay quien se para sobre las tarjetas
 *  - brota:     nace, se mece y se va en los espacios libres
 *  - cielo:     cruza por encima de la calle del pie
 *  - estadio:   el partido, sobre el escenario de Fútbol (estadio.ts)
 *  - fondo:     flota en las páginas que no tienen partes propias
 *  - seccion:   lo de cada sección (hielo, uvas, papitas…), sin tema
 *
 * Donde hay texto, todo se desvanece: nada se mueve tras las letras. Solo
 * trabaja lo que está en pantalla, y nada con "reducir movimiento".
 */
import { definiciones } from '@/temas/registro';
import type { Ambiente, Movimiento } from '@/temas/tipos';
import { Estadio } from './estadio';
import { dibujar as trazar, type Forma } from './formas';
import { Pirotecnia } from './pirotecnia';

const clasico: Ambiente = {
  cuelga: 'farolito',
  vuela: 'burbuja',
  movimiento: 'sube',
  asoma: 'botella',
  salta: 'chapa',
  brota: 'limon',
};
const porTema = new Map<string, Ambiente>(definiciones.map((d) => [d.id, d.ambiente]));

/** Lo que identifica a cada sección de la tienda. */
const porSeccion: Record<string, { formas: Forma[]; movimiento: Movimiento }> = {
  licores: { formas: ['hielo', 'limon'], movimiento: 'cae' },
  cervezas: { formas: ['gas', 'gas', 'chapa'], movimiento: 'sube' },
  vinos: { formas: ['uvas'], movimiento: 'cae' },
  snacks: { formas: ['papita'], movimiento: 'rebota' },
  refrescos: { formas: ['refresco', 'refresco', 'limon'], movimiento: 'sube' },
  panaderia: { formas: ['pan', 'espiga'], movimiento: 'cruza' },
  abarrotes: { formas: ['cafe', 'espiga'], movimiento: 'cae' },
};

interface Pieza {
  forma: Forma;
  x: number;
  y: number;
  /** Cercanía de 0 a 1: lo cercano es más grande y rápido. */
  z: number;
  fase: number;
  /** Hacia dónde va lo que cruza. */
  lado: 1 | -1;
  alfa: number;
  /** Solo lo que salta. */
  vx: number;
  vy: number;
  vida: number;
}
interface Caja {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Lienzo2D = CanvasRenderingContext2D;

const azar = (a: number, b: number) => a + Math.random() * (b - a);

// Lo que no se debe tapar
const TEXTOS =
  ':is(h1,h2,h3,p,label,legend,dt,dd,.precio,.tarjeta-producto__pie,.migas,.tarjeta-seccion__nombre,.bloque__cabecera a,.boton-mas,.pasos__lista,button)';

/** Un título ocupa todo el ancho aunque sea corto: cuentan solo sus letras. */
function medida(e: Element): DOMRect {
  if (!/^(H[1-3]|P)$/.test(e.tagName)) return e.getBoundingClientRect();
  const letras = document.createRange();
  letras.selectNodeContents(e);
  return letras.getBoundingClientRect();
}

class Zona {
  visible = false;
  private c: Lienzo2D;
  private ancho = 0;
  private alto = 0;
  private piezas: Pieza[] = [];
  private textos: Caja[] = [];
  private tarjetas: Caja[] = [];
  private medidoEn = 0;
  private proximo = 0;
  private scroll = scrollY;
  private modo: string;
  private elenco: Ambiente = clasico;
  private fuegos: Pirotecnia | null = null;

  constructor(readonly lienzo: HTMLCanvasElement) {
    this.modo = lienzo.dataset.ambiente || 'fondo';
    this.c = lienzo.getContext('2d')!;
  }

  vestir(elenco: Ambiente) {
    this.elenco = elenco;
    this.fuegos = this.modo === 'productos' && elenco.cielo === 'fuegos' ? this.encender() : null;
    this.piezas = [];
    this.medidoEn = 0;
  }

  /** Fuegos sobre el escenario: buscan un pedazo de cielo libre para estallar. */
  private encender(): Pirotecnia {
    let destino = 0;
    const ciudad = () =>
      this.lienzo.parentElement!.querySelector<HTMLElement>('.escenario')?.offsetHeight ?? 0;
    return new Pirotecnia({
      salida: () => {
        const base = this.alto - ciudad() * 0.55;
        let x = 0;
        for (let i = 0; i < 12; i++) {
          x = azar(0.03, 0.97) * this.ancho;
          // Más de la mitad estalla sobre la ciudad; el resto, entre los productos
          destino =
            Math.random() < 0.6
              ? this.alto - ciudad() * azar(0.8, 1.3)
              : azar(this.alto * 0.05, this.alto - ciudad() * 1.3);
          if (!this.tapa(this.tarjetas, x, destino, 0) && !this.tapa(this.textos, x, destino, 40))
            break;
        }
        // Los de arriba salen de detrás de los productos: el viaje no se eterniza
        return [x, Math.min(base, destino + 420)];
      },
      techo: () => destino,
      tamano: this.ancho < 700 ? 0.75 : 1.25,
      cada: 0.5,
      tapa: (x, y) => this.tapa(this.textos, x, y, 4),
    });
  }

  private nueva(forma: Forma, extra: Partial<Pieza> = {}): Pieza {
    return {
      forma,
      x: Math.random() * this.ancho,
      y: Math.random() * this.alto,
      z: Math.random(),
      fase: Math.random() * 300,
      lado: Math.random() < 0.5 ? 1 : -1,
      alfa: 0,
      vx: 0,
      vy: 0,
      vida: 0,
      ...extra,
    };
  }

  private medir() {
    const caja = this.lienzo.getBoundingClientRect();
    const { width, height } = caja;
    if (Math.abs(width - this.ancho) > 1 || Math.abs(height - this.alto) > 1) {
      const dpr = Math.min(devicePixelRatio, 1.5);
      const otroAncho = Math.abs(width - this.ancho) > 1;
      this.ancho = width;
      this.alto = height;
      this.lienzo.width = width * dpr;
      this.lienzo.height = height * dpr;
      this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (otroAncho) this.piezas = [];
    }
    const raiz =
      this.modo === 'fondo' ? document.querySelector('main')! : this.lienzo.parentElement!;
    const cajas = (selector: string): Caja[] =>
      [...raiz.querySelectorAll(selector)]
        .map(medida)
        // En una parte cuenta todo, aunque todavía no se vea: ahí se elige dónde brotar
        .filter(
          (r) => r.width > 0 && (this.modo !== 'fondo' || (r.bottom > 0 && r.top < innerHeight)),
        )
        .map((r) => ({ x: r.left - caja.left, y: r.top - caja.top, w: r.width, h: r.height }));
    this.textos = cajas(this.modo === 'fondo' ? `${TEXTOS},[data-zona]` : TEXTOS);
    if (['productos', 'brota', 'ofertas'].includes(this.modo))
      this.tarjetas = cajas('.tarjeta-producto__imagen');
  }

  private tapa(lista: Caja[], x: number, y: number, m: number) {
    return lista.some((b) => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m);
  }

  private dibujar(p: Pieza, r: number, t: number, giro = 0, alfa = p.alfa) {
    if (alfa < 0.02 || r < 0.5) return;
    const { c } = this;
    c.save();
    c.globalAlpha = Math.min(1, alfa);
    c.translate(p.x, p.y);
    if (giro) c.rotate(giro);
    c.scale((r / 12) * (this.voltea(p) ? -1 : 1), r / 12);
    trazar(c, p.forma, t + p.fase);
    c.restore();
  }
  private voltea = (p: Pieza) => p.lado < 0 && p.vida === -1;

  /** Vuelo libre: cae, sube, cruza o rebota, y vuelve a entrar por el otro lado. */
  private volar(
    movimiento: Movimiento,
    elegir: () => Forma,
    cuantas: number,
    tamano: number,
    t: number,
    dt: number,
  ) {
    const { ancho, alto } = this;
    while (this.piezas.length < cuantas)
      this.piezas.push(this.nueva(elegir(), { vida: movimiento === 'cruza' ? -1 : 0 }));
    const bajo = this.modo === 'fondo' ? scrollY - this.scroll : 0;
    this.scroll = scrollY;
    // Los pisos donde rebota: el borde de arriba de cada fila de productos
    const pisos = this.tarjetas.length
      ? [...new Set(this.tarjetas.map((b) => Math.round(b.y)))]
      : [alto];
    for (const p of this.piezas) {
      const r = tamano * (0.7 + p.z * 0.6);
      let giro: number;
      if (movimiento === 'cruza') {
        p.x += p.lado * (34 + p.z * 38) * dt;
        p.y += Math.sin(t * 1.1 + p.fase) * 16 * dt - bajo * (0.15 + p.z * 0.35);
        giro = 0.12 * Math.sin(t * 1.1 + p.fase);
      } else if (movimiento === 'rebota') {
        p.x += p.lado * (46 + p.z * 30) * dt;
        const piso = pisos[Math.floor(p.fase) % pisos.length]!;
        const salto = pisos[0] === alto ? 74 : 40;
        p.y = piso - r - Math.abs(Math.sin(t * 2.6 + p.fase)) * salto * (0.7 + p.z * 0.3);
        giro = (p.x / r) * 0.6;
      } else {
        p.y += (movimiento === 'sube' ? -1 : 1) * (16 + p.z * 26) * dt - bajo * (0.15 + p.z * 0.35);
        p.x += Math.sin(t * 0.6 + p.fase) * (8 + p.z * 10) * dt;
        giro = movimiento === 'cae' ? t * 0.3 * p.lado + p.fase : 0;
      }
      const m = r + 14;
      if (p.y > alto + m) p.y = -m;
      else if (p.y < -m) p.y = alto + m;
      if (p.x > ancho + m) p.x = -m;
      else if (p.x < -m) p.x = ancho + m;
      const oculto = this.tapa(this.textos, p.x, p.y, r + 5);
      const llega = oculto ? 0 : 0.65 + p.z * 0.35;
      p.alfa += (llega - p.alfa) * Math.min(1, dt * (oculto ? 14 : 3));
      this.dibujar(p, r, t, giro);
    }
  }

  private guirnalda(t: number) {
    const { c, ancho, elenco } = this;
    const chico = ancho < 700;
    const deHilo = elenco.cuelga === 'arana';
    const r = chico ? 27 : 36;
    const paso = chico ? 74 : 112;
    const n = Math.ceil(ancho / paso);
    if (this.piezas.length !== n)
      this.piezas = Array.from({ length: n }, (_, i) =>
        // fase fija: vecinos con otro color y a destiempo
        this.nueva(elenco.cuelga, { fase: i * 97.3, z: (i * 0.37) % 1 }),
      );
    // Cada tramo de cuerda cuelga entre dos clavos, tres piezas por tramo
    const tramo = paso * 3;
    const cuerda = (x: number) => 6 + Math.sin(((x % tramo) / tramo) * Math.PI) * 26;
    c.strokeStyle = getComputedStyle(this.lienzo).color;
    c.lineWidth = deHilo ? 1.2 : 2.4;
    c.globalAlpha = 0.55;
    if (!deHilo) {
      c.beginPath();
      for (let x = 0; x <= ancho + 8; x += 8) c.lineTo(x, cuerda(x));
      c.stroke();
    }
    this.piezas.forEach((p, i) => {
      const x = (i + 0.5) * paso;
      if (deHilo) {
        // Cada araña sube y baja por su hilo, y se mece un poco
        const largo = 14 + (0.5 + 0.5 * Math.sin(t * (0.5 + p.z * 0.5) + p.fase)) * 56;
        const vaiven = Math.sin(t * 0.9 + p.fase) * 5;
        const tam = r * (0.72 + p.z * 0.4);
        c.globalAlpha = 0.55;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + vaiven, largo + tam * 0.4);
        c.stroke();
        p.x = x + vaiven;
        p.y = largo + tam;
        this.dibujar(p, tam, t, 0, 1);
        return;
      }
      // Se mece desde la cuerda, no desde su centro
      const giro = 0.15 * Math.sin(t * 1.3 + i * 0.9);
      p.x = x - Math.sin(giro) * r;
      p.y = cuerda(x) + Math.cos(giro) * r - 2;
      this.dibujar(p, r, t, giro, 1);
    });
  }

  /** Alguien se asoma por encima de una tarjeta; el lienzo va detrás, así que la tarjeta lo tapa. */
  private asomar(t: number) {
    const n = this.tarjetas.length;
    if (!n) return;
    const p = this.nueva(this.elenco.asoma, { fase: 0 });
    const r = this.ancho < 700 ? 34 : 46;
    // Tres turnos a destiempo. En cada vuelta, otra tarjeta
    for (let turno = 0; turno < Math.min(3, n); turno++) {
      const reloj = t / 5.5 + turno / 3;
      const vuelta = Math.floor(reloj);
      const k = reloj - vuelta;
      const b = this.tarjetas[(vuelta * 3 + turno * 2 + ((vuelta * 7) % 5)) % n]!;
      // Sube con impulso, mira un rato y se esconde
      const s = Math.min(1, Math.sin(Math.PI * k) * 2.1);
      const sube = s < 1 && k < 0.5 ? 1 - (1 - s) ** 2 * Math.cos(s * 6) : s;
      p.x = b.x + b.w * (0.34 + 0.32 * (((vuelta * 13 + turno * 5) % 10) / 10));
      p.y = b.y + r + 2 - sube * r * 1.45;
      // Los textos de la fila de arriba mandan
      if (this.tapa(this.textos, p.x, b.y - r * 0.8, r * 0.45)) continue;
      this.dibujar(p, r, t + turno, 0.09 * Math.sin(t * 2.4 + turno), 1);
    }
  }

  /** Tres del elenco parados sobre las tarjetas de ofertas, dando brinquitos. */
  private posar(t: number) {
    const { elenco, tarjetas, ancho } = this;
    const visibles = tarjetas.filter((b) => b.x > ancho * 0.36 && b.x + b.w < ancho);
    const r = ancho < 700 ? 30 : 42;
    const quienes = [
      elenco.asoma,
      elenco.brota,
      elenco.cuelga === 'arana' ? 'calabaza' : elenco.asoma,
    ];
    visibles.slice(-3).forEach((b, i) => {
      const p = this.nueva(quienes[i % 3] as Forma, { fase: 0 });
      const brinco = Math.max(0, Math.sin(t * 2.6 - i * 1.1)) ** 2;
      p.x = b.x + b.w * (0.5 + 0.18 * Math.sin(i * 2.3));
      p.y = b.y - r * 0.9 - brinco * 12;
      if (this.tapa(this.textos, p.x, p.y, r * 0.7)) return;
      this.dibujar(p, r, t + i, 0.07 * Math.sin(t * 1.7 + i * 2), 1);
    });
  }

  private saltar(t: number, dt: number) {
    const { ancho, alto } = this;
    if (t > this.proximo) {
      this.proximo = t + azar(1.1, 2);
      // Un puñado desde la orilla izquierda o la derecha
      const izq = Math.random() < 0.5;
      for (let i = 0; i < (ancho < 700 ? 4 : 7); i++)
        this.piezas.push(
          this.nueva(this.elenco.salta, {
            x: izq ? -10 : ancho + 10,
            y: alto * azar(0.55, 0.95),
            vx: (izq ? 1 : -1) * azar(60, Math.min(420, ancho * 0.45)),
            vy: -azar(170, 380),
          }),
        );
    }
    for (const p of this.piezas) {
      p.vida += dt;
      p.vy += 190 * dt;
      p.vx *= 1 - 0.35 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // Va rápido: se mira un poco adelante para llegar ya desvanecido
      const oculto =
        this.tapa(this.textos, p.x, p.y, 16) ||
        this.tapa(this.textos, p.x + p.vx * 0.15, p.y + p.vy * 0.15, 16);
      p.alfa += ((oculto ? 0 : 1) - p.alfa) * Math.min(1, dt * (oculto ? 18 : 6));
      this.dibujar(p, 17 + p.z * 11, t, p.vida * p.lado * 1.6);
    }
    this.piezas = this.piezas.filter((p) => p.y < alto + 30);
  }

  private brotar(t: number, dt: number) {
    const cuantas = Math.max(4, Math.min(9, Math.round(this.ancho / 150)));
    if (this.piezas.length < cuantas && t > this.proximo) {
      this.proximo = t + 0.35;
      // Busca un espacio libre de textos y de tarjetas
      for (let i = 0; i < 14; i++) {
        const x = azar(12, this.ancho - 12);
        const y = azar(16, this.alto - 16);
        const lejos = this.piezas.every((q) => Math.hypot(q.x - x, q.y - y) > 96);
        if (lejos && !this.tapa(this.textos, x, y, 24) && !this.tapa(this.tarjetas, x, y, -4)) {
          this.piezas.push(this.nueva(this.elenco.brota, { x, y }));
          break;
        }
      }
    }
    const dura = 6;
    for (const p of this.piezas) {
      // Si algo se corrió (cargó la lista, cambió el tema), se despide antes
      if (p.vida < dura * 0.85 && this.tapa(this.textos, p.x, p.y, 14)) p.vida = dura * 0.85;
      p.vida += dt;
      const k = p.vida / dura;
      // Nace con un rebote y se va encogiendo
      const nace = Math.min(1, k * 7);
      const tam = nace < 1 ? 1 - (1 - nace) ** 2 * Math.cos(nace * 7) : Math.min(1, (1 - k) * 7);
      this.dibujar(p, (23 + p.z * 11) * Math.max(0, tam), t, 0.08 * Math.sin(t * 1.6 + p.fase), 1);
    }
    this.piezas = this.piezas.filter((p) => p.vida < dura);
  }

  pintar(ahora: number, dt: number) {
    const t = ahora / 1000;
    if (ahora - this.medidoEn > 250) {
      this.medidoEn = ahora;
      this.medir();
    }
    const { c, ancho, alto, elenco } = this;
    if (!ancho || !alto) return;
    c.clearRect(0, 0, ancho, alto);
    const area = ancho * alto;
    this.fuegos?.pintar(c, dt);
    switch (this.modo) {
      case 'guirnalda':
        return this.guirnalda(t);
      case 'productos':
        this.volar(
          elenco.movimiento,
          () => elenco.vuela,
          elenco.movimiento === 'rebota'
            ? Math.max(2, Math.round(ancho / 420))
            : Math.min(13, Math.max(6, Math.round(area / 75_000))),
          25,
          t,
          dt,
        );
        return this.asomar(t);
      case 'ofertas':
        this.saltar(t, dt);
        return this.posar(t);
      case 'brota':
        return this.brotar(t, dt);
      case 'cielo':
        return this.volar(
          elenco.movimiento,
          () => elenco.vuela,
          elenco.movimiento === 'rebota' ? 2 : Math.max(3, Math.round(ancho / 210)),
          21,
          t,
          dt,
        );
      case 'seccion': {
        const s = porSeccion[this.lienzo.dataset.seccion ?? ''] ?? {
          formas: ['burbuja' as Forma],
          movimiento: 'sube' as Movimiento,
        };
        return this.volar(
          s.movimiento,
          () => s.formas[this.piezas.length % s.formas.length]!,
          Math.max(6, Math.round(ancho / 95)),
          25,
          t,
          dt,
        );
      }
      default:
        return this.volar(
          elenco.movimiento,
          () => elenco.vuela,
          Math.min(12, Math.max(5, Math.round(area / 95_000))),
          22,
          t,
          dt,
        );
    }
  }
}

export function iniciarAmbiente(lienzos: Iterable<HTMLCanvasElement>): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const raiz = document.documentElement;
  const zonas = new Map(
    [...lienzos].map(
      (l) => [l, l.dataset.ambiente === 'estadio' ? new Estadio(l) : new Zona(l)] as const,
    ),
  );

  const vestir = () => {
    const elenco = porTema.get(raiz.dataset.temporada ?? '') ?? clasico;
    zonas.forEach((z) => z.vestir(elenco));
  };
  vestir();
  new MutationObserver(vestir).observe(raiz, { attributeFilter: ['data-temporada'] });

  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) zonas.get(e.target as HTMLCanvasElement)!.visible = e.isIntersecting;
  });
  zonas.forEach((_, l) => io.observe(l));

  let cuadro = 0;
  let antes = 0;
  let ultimo = 0;
  let ritmo = 16;
  let saltear = false;
  const pintar = (ahora: number) => {
    cuadro = requestAnimationFrame(pintar);
    // En un equipo lento, el ambiente cede cuadros para que deslizar siga fluido
    ritmo += (ahora - ultimo - ritmo) * 0.05;
    ultimo = ahora;
    saltear = !saltear && ritmo > 21;
    if (saltear) return;
    const dt = Math.min(0.08, (ahora - antes) / 1000);
    antes = ahora;
    zonas.forEach((z) => z.visible && z.pintar(ahora, dt));
  };
  const correr = () => {
    cancelAnimationFrame(cuadro);
    if (document.visibilityState !== 'visible') return;
    antes = ultimo = performance.now();
    cuadro = requestAnimationFrame(pintar);
  };
  document.addEventListener('visibilitychange', correr);
  correr();
}
