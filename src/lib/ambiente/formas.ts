/**
 * Los personajes que se mueven por la tienda.
 *
 * Casi todos son renders 3D (scripts/objetos): una tira de cuadros en
 * public/objetos que se recorre para aletear, girar u ondear. Las luces
 * (chispas, brasas, fuegos artificiales) se dibujan aquí, porque un render
 * no brilla mejor y pesa más.
 */
export type Pincel = (c: CanvasRenderingContext2D, t: number) => void;
type C = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const { sin, cos, abs } = Math;

// Crear un Path2D por cuadro sería caro: se guardan
const trazos = new Map<string, Path2D>();
function ruta(d: string): Path2D {
  let p = trazos.get(d);
  if (!p) trazos.set(d, (p = new Path2D(d)));
  return p;
}
/** Relleno. */
function f(c: C, d: string, color: string) {
  c.fillStyle = color;
  c.fill(ruta(d));
}
/** Línea. */
function l(c: C, d: string, color: string, grosor = 1.6) {
  c.strokeStyle = color;
  c.lineWidth = grosor;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(ruta(d));
}
const circulo = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
/** Dibujos de luz, centrados en 0,0 sobre una grilla de -12 a 12. */
const luces = {
  fuegos(c, t) {
    const k = (t * 0.55) % 1;
    c.globalAlpha *= 1 - k * k;
    const color = ['#e8b23c', '#5f83ea', '#e0607e'][Math.floor(t * 0.55) % 3]!;
    const a = 3 + k * 7;
    c.strokeStyle = color;
    c.lineWidth = 1.7;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const g = (TAU / 10) * i;
      c.moveTo(cos(g) * a * 0.55, sin(g) * a * 0.55);
      c.lineTo(cos(g) * a * 1.2, sin(g) * a * 1.2);
    }
    c.stroke();
  },
  brasa(c, t) {
    c.globalAlpha *= 0.6 + 0.4 * sin(t * 5);
    f(c, circulo(0, 0, 9), '#f7932233');
    f(c, circulo(0, 0, 4), '#f28a1e');
  },
  chispa(c, t) {
    c.rotate(t);
    f(c, 'M0-11 1.5-1.5 11 0 1.5 1.5 0 11-1.5 1.5-11 0-1.5-1.5z', '#ffc85c');
  },
  destello(c, t) {
    const k = 0.4 + 0.6 * abs(sin(t * 1.6));
    c.scale(k, k);
    f(c, 'M0-12 1.5-1.5 12 0 1.5 1.5 0 12-1.5 1.5-12 0-1.5-1.5z', '#d9a840');
  },
  gas(c) {
    f(c, circulo(0, 0, 8), '#ffffff44');
    l(c, circulo(0, 0, 8), '#d9a13a', 1.4);
    l(c, 'M-4-2a4 4 0 0 1 3-3', '#fff', 1.4);
  },
  refresco(c) {
    f(c, circulo(0, 0, 8), '#7fd4e855');
    l(c, circulo(0, 0, 8), '#2486a6', 1.4);
    l(c, 'M-4-2a4 4 0 0 1 3-3', '#ffffff', 1.4);
  },
} satisfies Record<string, Pincel>;

/** Cuadros por segundo de cada tira. 0: un solo cuadro. */
const tiras = {
  // Clásico
  farolito: 0,
  burbuja: 0,
  botella: 0,
  chapa: 9,
  limon: 0,
  // Navidad (el bombillo cambia de color, no gira)
  bombillo: 0.7,
  copo: 6,
  regalo: 0,
  estrella: 8,
  baston: 0,
  // Año Nuevo
  serpentina: 0,
  confeti: 12,
  copa: 0,
  gota: 0,
  // Amor
  corazon: 0,
  globo: 5,
  carta: 0,
  petaloRosa: 8,
  rosa: 0,
  // Semana Santa
  palma: 0,
  paloma: 13,
  empanada: 0,
  espiga: 0,
  guaria: 0,
  // Verano (el banderín no cambia de color: cada uno nace con el suyo)
  banderin: 0,
  gaviota: 9,
  sol: 0,
  hielo: 0,
  coco: 0,
  // Padre
  chorizo: 0,
  jarra: 0,
  llama: 14,
  // Madre
  margarita: 0,
  mariposa: 13,
  taza: 0,
  petalo: 8,
  tulipan: 0,
  // Patrias
  bandera: 9,
  farol: 0,
  carreta: 0,
  tricolor: 12,
  trompo: 16,
  // Halloween
  arana: 8,
  murcielago: 16,
  fantasma: 7,
  calabaza: 0,
  ojos: 6,
  // Fútbol
  bufanda: 0,
  balon: 14,
  trofeo: 0,
  papelCancha: 12,
  tarjeta: 9,
  // Black Friday
  etiqueta: 0,
  bolsa: 0,
  porciento: 8,
  rayo: 8,
  // Secciones de la tienda
  uvas: 0,
  papita: 8,
  pan: 0,
  cafe: 8,
} as const;

export type Forma = keyof typeof luces | keyof typeof tiras;

/** Súbalo al volver a renderizar: el navegador guarda las tiras 7 días. */
const VERSION = 1;
const cargadas = new Map<string, HTMLImageElement>();

function tira(nombre: string): HTMLImageElement {
  let i = cargadas.get(nombre);
  if (!i) {
    i = new Image();
    i.decoding = 'async';
    i.src = `/objetos/${nombre}.webp?v=${VERSION}`;
    cargadas.set(nombre, i);
  }
  return i;
}

/** Dibuja la forma centrada en 0,0 con radio 12. t: segundos, con su desfase. */
export function dibujar(c: CanvasRenderingContext2D, forma: Forma, t: number): void {
  if (forma in luces) {
    luces[forma as keyof typeof luces](c, t);
    return;
  }
  const i = tira(forma);
  if (!i.complete || !i.naturalWidth) return;
  const lado = i.naturalHeight;
  const cuadros = Math.round(i.naturalWidth / lado);
  const ritmo = tiras[forma as keyof typeof tiras];
  // Sin ritmo pero con varios cuadros (banderín): son variantes, una por pieza
  const cuadro = Math.floor(ritmo ? t * ritmo : t / 97) % cuadros;
  c.drawImage(i, cuadro * lado, 0, lado, lado, -12, -12, 24, 24);
}

/** Todas las formas, para revisar en las pruebas que cada tira exista. */
export const conTira = Object.keys(tiras);
