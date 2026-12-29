/**
 * Los dibujos que se mueven por la tienda. Cada uno se traza centrado en
 * 0,0 sobre una grilla de -12 a 12, con sus propios colores, y recibe el
 * tiempo en segundos para aletear, girar, parpadear o latir.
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
/** Dibuja algo con su propio movimiento sin afectar lo que sigue. */
function parte(c: C, mover: () => void, dibujar: () => void) {
  c.save();
  mover();
  dibujar();
  c.restore();
}
function petalos(c: C, n: number, d: string, color: string) {
  for (let i = 0; i < n; i++)
    parte(
      c,
      () => c.rotate((TAU / n) * i),
      () => f(c, d, color),
    );
}
/** El color que toca según el momento en que nació la pieza (t incluye su fase). */
const VAPOR = '#a89a8c';
const vapor = (c: C, t: number, x: number) => {
  c.globalAlpha *= 0.55 + 0.35 * sin(t * 2 + x);
  l(c, `M${x}-6c2-2-2-4 0-6`, VAPOR, 1.3);
};
const papel =
  (a: string, b: string): Pincel =>
  (c, t) => {
    const v = cos(t * 2.4);
    c.scale(1, 0.2 + 0.8 * abs(v));
    f(c, 'M-8-5H8V5H-8z', v > 0 ? a : b);
  };

const HOJITA = 'M0 0C-4-3-4-9 0-12 4-9 4-3 0 0z';
const CORAZON = 'M0 10C-18-2-8-14 0-5 8-14 18-2 0 10z';
const ESTRELLA = 'M0-11 3.2-3.6 11-3 5 2.2 7 10 0 5.8-7 10-5 2.2-11-3-3.2-3.6z';

export const formas = {
  // ── Clásico ──
  burbuja(c) {
    f(c, circulo(0, 0, 9), '#e8a93a55');
    l(c, circulo(0, 0, 9), '#d9922a');
    l(c, 'M-5-2a5 5 0 0 1 4-4', '#fff6dc');
  },
  chapa(c, t) {
    c.rotate(t * 1.4);
    petalos(c, 12, 'M-3-8h6l-1.5-4h-3z', '#b8431a');
    f(c, circulo(0, 0, 9), '#d9582a');
    l(c, circulo(0, 0, 6), '#ffe2b8', 1.2);
    f(c, 'M0-4 1.2-1.2 4 0 1.2 1.2 0 4-1.2 1.2-4 0-1.2-1.2z', '#ffe2b8');
  },
  farolito(c, t) {
    l(c, 'M0-12v4', '#5b4636', 1.5);
    c.globalAlpha *= 0.75 + 0.25 * sin(t * 2.2);
    f(c, circulo(0, 1, 12), '#ffd36a33');
    f(c, 'M-3-8h6v3h-6z', '#5b4636');
    f(c, 'M0-5c6 0 8 4 7 8-1 4-4 5-7 5s-6-1-7-5c-1-4 1-8 7-8z', '#f6b73c');
    l(c, 'M-3 0c0 3 1 5 3 6', '#fff3c9');
  },
  botella(c) {
    f(c, 'M-2.5-12h5v6c4 2 5 4 5 7v11h-15V1c0-3 1-5 5-7z', '#7a4422');
    f(c, 'M-7.5 2h15v6h-15z', '#f3dcae');
    f(c, 'M-3-12.5h6v3h-6z', '#e0a32e');
  },
  limon(c, t) {
    c.rotate(t * 0.7);
    f(c, circulo(0, 0, 11), '#6fae3b');
    f(c, circulo(0, 0, 9), '#eef5c8');
    petalos(c, 8, 'M0-1C-3-4-2.5-8 0-8 2.5-8 3-4 0-1z', '#a9d34f');
  },

  // ── Navidad ──
  bombillo(c, t) {
    const luz = ['#e5383b', '#f2b632', '#2f9e57', '#3a86d1'];
    const color = luz[abs(Math.floor(t * 0.8)) % 4]!;
    f(c, circulo(0, 3, 11), `${color}33`);
    f(c, 'M-3-11h6v5h-6z', '#3d5a48');
    f(c, 'M0-6c5 1 6 5 6 8 0 4-3 7-6 10-3-3-6-6-6-10 0-3 1-7 6-8z', color);
    l(c, 'M-3 0c0 3 1 4 2 5', '#ffffffaa', 1.3);
  },
  copo(c) {
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      l(c, 'M0 0V-11M-3-9 0-6 3-9', '#7fbbe0');
    }
  },
  regalo(c, t) {
    f(c, 'M-10-4h20v18h-20z', '#c9252b');
    f(c, 'M-2-4h4v18h-4z', '#f0c04a');
    f(c, 'M-11-7h22v5h-22z', '#a5191f');
    f(c, 'M-2-7h4v5h-4z', '#f0c04a');
    c.scale(1 + 0.08 * sin(t * 3), 1);
    l(c, 'M0-7C-3-13-9-12-7-8-6-6-2-7 0-7 3-13 9-12 7-8 6-6 2-7 0-7', '#f0c04a', 2);
  },
  estrella(c, t) {
    const k = 0.8 + 0.2 * sin(t * 3);
    c.scale(k, k);
    f(c, ESTRELLA, '#f4c542');
  },
  baston(c, t) {
    c.rotate(0.14 * sin(t * 2));
    const d = 'M-4 12V-5a5 5 0 0 1 10 0v2';
    l(c, d, '#d3262c', 6);
    l(c, d, '#ffffff', 4.4);
    c.lineCap = 'butt';
    c.setLineDash([3.4, 3.4]);
    c.strokeStyle = '#d3262c';
    c.stroke(ruta(d));
    c.setLineDash([]);
  },

  // ── Año Nuevo ──
  serpentina(c, t) {
    c.scale(1, 1 + 0.12 * sin(t * 2));
    l(c, 'M0-12c7 1 7 5 0 5s-7 4 0 5 7 4 0 5-7 4 0 6', '#4f74d8', 2.4);
    l(c, 'M5-12c5 2 4 5 0 6s-5 4 0 5', '#d9a637', 2.2);
  },
  confeti: papel('#e8be62', '#6d8fe6'),
  copa(c, t) {
    f(c, 'M-6-12h12l-1 11c-.5 4-2 6-5 6s-4.5-2-5-6z', '#c9d6f5aa');
    f(c, 'M-5.5-7h11l-.5 6c-.5 3-2 5-5 5s-4.5-2-5-5z', '#f0c757');
    l(c, 'M-6-12h12l-1 11c-.5 4-2 6-5 6s-4.5-2-5-6zM0 5v9', '#8296c9', 1.2);
    for (const x of [-2.5, 0.5, 2.5])
      f(c, circulo(x, 2 - ((t * 3 + x * 5 + 90) % 8), 0.9), '#fffbe8');
  },
  gota(c) {
    f(c, circulo(0, 0, 7), '#ffe9a8aa');
    l(c, circulo(0, 0, 7), '#fff6d6');
  },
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

  // ── Amor y amistad ──
  corazon(c, t) {
    const k = 0.88 + 0.12 * abs(sin(t * 2.4));
    c.scale(k, k);
    f(c, CORAZON, '#e8456f');
    l(c, 'M-7-2c0-3 2-4 3-4', '#ffd0dc');
  },
  globo(c, t) {
    c.rotate(0.12 * sin(t * 1.3));
    l(c, 'M0 6c3 3-3 5 0 10', '#c58a9b', 1);
    parte(
      c,
      () => c.translate(0, -3),
      () => f(c, CORAZON, '#f0557f'),
    );
    l(c, 'M-6-6c0-2 1-3 2-3', '#ffdbe5');
  },
  carta(c) {
    f(c, 'M-12-7h24V12h-24z', '#fff4ee');
    l(c, 'M-12-7h24V12h-24zM-12-7 0 3 12-7', '#d98a9f', 1.3);
    parte(
      c,
      () => {
        c.translate(0, 1);
        c.scale(0.4, 0.4);
      },
      () => f(c, CORAZON, '#e8456f'),
    );
  },
  petaloRosa(c, t) {
    c.scale(0.5 + 0.5 * abs(cos(t)), 1);
    f(c, 'M0 11C-12 3-9-10 0-7 9-10 12 3 0 11z', '#ffb3c6');
    l(c, 'M0 8C-3 2-2-2 0-5', '#e8456f77', 1);
  },
  rosa(c, t) {
    c.rotate(0.12 * sin(t * 1.5));
    l(c, 'M0 0v13', '#3f8a5c', 1.8);
    f(c, 'M0 8c4-4 7-3 8-2-2 3-5 4-8 2z', '#3f8a5c');
    f(c, circulo(0, -4, 7.5), '#c21d4e');
    l(c, 'M-4-4a4 4 0 0 1 8 0 3 3 0 0 1-6 0 2 2 0 0 1 3-1', '#ff9db5', 1.3);
  },

  // ── Semana Santa ──
  palma(c, t) {
    c.rotate(0.1 * sin(t * 1.4));
    l(c, 'M0-12C2-4 1 4-1 13', '#5f8a3c', 1.5);
    for (let i = 0; i < 6; i++) {
      const y = -9 + i * 3.4;
      const w = 9 - abs(i - 2) * 1.3;
      l(c, `M1 ${y}q${-w * 0.7} 0${-w} 5M1 ${y}q${w * 0.7} 0${w} 5`, '#86ad52', 1.9);
    }
  },
  paloma(c, t) {
    f(
      c,
      'M-12 5c4-1 5-5 9-6 4-1 6-1 8-4 1-2 4-2 4 0l3 1-3 1c0 6-5 8-10 8-4 0-7 0-11 0z',
      '#efeafb',
    );
    l(
      c,
      'M-12 5c4-1 5-5 9-6 4-1 6-1 8-4 1-2 4-2 4 0l3 1-3 1c0 6-5 8-10 8-4 0-7 0-11 0z',
      '#8677ad',
      1,
    );
    parte(
      c,
      () => c.scale(1, sin(t * 7)),
      () => {
        f(c, 'M3 0C1-8-4-12-8-12c0 6 1 10 5 13z', '#d9cff0');
        l(c, 'M3 0C1-8-4-12-8-12c0 6 1 10 5 13z', '#8677ad', 1);
      },
    );
  },
  empanada(c, t) {
    parte(
      c,
      () => c.translate(0, -4),
      () => vapor(c, t, 0),
    );
    f(c, 'M-12 8a12 13 0 0 1 24 0z', '#d99a4a');
    f(c, 'M-9 8a9 10 0 0 1 18 0z', '#e9b566');
    l(c, 'M-10 2l3 1M-7-2l2 3M-2-4l1 3M3-4 2-1M8-1 5 1M10 3 7 4', '#b27430', 1.3);
  },
  espiga(c, t) {
    c.rotate(0.15 * sin(t * 1.8));
    l(c, 'M0 12V-8', '#d9b35c', 1.4);
    for (const y of [-8, -4, 0, 4])
      f(c, `M0 ${y + 4}c-5-1-5-4-4-6 3 1 4 3 4 6 0-3 1-5 4-6 1 2 1 5-4 6z`, '#f0cd74');
  },
  guaria(c, t) {
    c.rotate(0.15 * sin(t));
    petalos(c, 5, HOJITA, '#a45cc0');
    f(c, 'M-4 1c0 6 8 6 8 0-2-3-6-3-8 0z', '#d76bc4');
    f(c, circulo(0, 0, 2), '#f7dc6b');
  },

  // ── Verano ──
  banderin(c, t) {
    c.transform(1, 0, 0.15 * sin(t * 2.5), 1, 0, 0);
    f(c, 'M-9-10H9L0 11z', ['#ff7d5c', '#ffc145', '#26b3c2'][abs(Math.floor(t / 97)) % 3]!);
    l(c, 'M-9-10H9', '#ffffff', 1.5);
  },
  gaviota(c, t) {
    const a = 5 * sin(t * 4);
    l(c, `M-12 ${-a}Q-6 ${-6 - a * 0.4} 0 0Q6 ${-6 - a * 0.4} 12 ${-a}`, '#5d8fa3', 2.2);
  },
  sol(c, t) {
    parte(
      c,
      () => c.rotate(t * 0.5),
      () => petalos(c, 10, 'M-1.4-9h2.8L0-13z', '#f7a823'),
    );
    f(c, circulo(0, 0, 7.5), '#ffc83d');
    l(c, 'M-3-1v.5M3-1v.5M-3 2c2 2 4 2 6 0', '#a8620f', 1.3);
  },
  hielo(c, t) {
    c.rotate(0.3 * sin(t));
    f(c, 'M-8-6l8-4 8 4v9l-8 5-8-5z', '#cdeef6cc');
    l(c, 'M-8-6l8-4 8 4v9l-8 5-8-5zM-8-6l8 4 8-4M0-2V8', '#6dbcd0', 1.2);
    l(c, 'M-5 0v3', '#ffffff');
  },
  coco(c, t) {
    c.rotate(0.08 * sin(t * 1.5));
    l(c, 'M2-4 7-13', '#ff7d5c', 1.8);
    f(c, 'M-10-2a10 11 0 0 0 20 0z', '#7a5236');
    f(c, 'M-10-2a10 3 0 0 0 20 0 10 3 0 0 0-20 0z', '#fff8ec');
    f(c, circulo(-6, -4, 3), '#ff9fb5');
  },

  // ── Día del Padre ──
  chorizo(c, t) {
    c.rotate(0.08 * sin(t * 2));
    l(c, 'M0-12v5', '#8a5a34', 1.2);
    l(c, 'M0-5c4 4 4 9 0 14', '#a83a1f', 7);
    l(c, 'M0-3c2 3 2 6 1 9', '#d9694a', 1.5);
  },
  brasa(c, t) {
    c.globalAlpha *= 0.6 + 0.4 * sin(t * 5);
    f(c, circulo(0, 0, 9), '#f7932233');
    f(c, circulo(0, 0, 4), '#f28a1e');
  },
  jarra(c, t) {
    l(c, 'M7-2h4c2 0 2 9 0 9H7', '#c9a56a', 2.2);
    f(c, 'M-8-7H7v21H-8z', '#eda52f');
    l(c, 'M-4 0v12M0 0v12M4 0v12', '#ffd27a', 1.3);
    const s = 0.6 * sin(t * 2);
    f(
      c,
      `${circulo(-6, -7 + s, 3.5)}${circulo(-1, -9 - s, 4)}${circulo(4, -8 + s, 3.8)}`,
      '#fff3dc',
    );
    l(c, 'M-9-5c4 2 12 2 17 0', '#e5d3b0', 1);
  },
  chispa(c, t) {
    c.rotate(t);
    f(c, 'M0-11 1.5-1.5 11 0 1.5 1.5 0 11-1.5 1.5-11 0-1.5-1.5z', '#ffc85c');
  },
  llama(c, t) {
    const k = 1 + 0.12 * sin(t * 6);
    c.scale(1, k);
    f(c, 'M0-12c2 5 8 7 8 14a8 9 0 0 1-16 0c0-4 2-5 3-8 2 1 3 2 3 3 2-2 3-5 2-9z', '#e8611c');
    f(c, 'M0-2c1 3 4 4 4 7a4 5 0 0 1-8 0c0-3 3-4 4-7z', '#ffc94a');
  },

  // ── Día de la Madre ──
  margarita(c, t) {
    c.rotate(0.12 * sin(t * 1.6));
    petalos(c, 8, 'M0-1C-3.5-4-3-11 0-11 3-11 3.5-4 0-1z', '#ffffff');
    for (let i = 0; i < 8; i++) {
      c.rotate(TAU / 8);
      l(c, 'M0-1C-3.5-4-3-11 0-11 3-11 3.5-4 0-1z', '#e3a5bd', 0.7);
    }
    f(c, circulo(0, 0, 3), '#f3b93f');
  },
  mariposa(c, t) {
    parte(
      c,
      () => c.scale(0.25 + 0.75 * abs(cos(t * 5)), 1),
      () => {
        f(c, 'M0 0C-4-12-14-10-11-2-10 1-4 2 0 0 4-12 14-10 11-2 10 1 4 2 0 0z', '#e0719f');
        f(c, 'M0 0C-8 1-10 9-4 9-1 8 0 4 0 0 8 1 10 9 4 9 1 8 0 4 0 0z', '#f2a3c1');
        f(c, circulo(-7, -4, 1.5) + circulo(7, -4, 1.5), '#fff');
      },
    );
    l(c, 'M0-4v10M0-4l-3-5M0-4l3-5', '#6b3b50', 1.3);
  },
  taza(c, t) {
    for (const x of [-3, 2])
      parte(
        c,
        () => c.translate(0, -1),
        () => vapor(c, t, x),
      );
    l(c, 'M8-2h3c2 0 2 7-3 7', '#c96a92', 2);
    f(c, 'M-9-5H9V4c0 5-3 8-9 8s-9-3-9-8z', '#f7c9da');
    parte(
      c,
      () => {
        c.translate(0, 3);
        c.scale(0.35, 0.35);
      },
      () => f(c, CORAZON, '#d86a98'),
    );
  },
  petalo(c, t) {
    c.scale(0.5 + 0.5 * abs(cos(t * 1.1)), 1);
    f(c, 'M0 11C-9 4-8-9 0-11 8-9 9 4 0 11z', '#ffd9e6');
    l(c, 'M0 8V-6', '#e9a0bd', 0.8);
  },
  tulipan(c, t) {
    c.rotate(0.1 * sin(t * 1.3));
    l(c, 'M0 0v13', '#5f9a62', 1.8);
    f(c, 'M0 12c-6-2-7-6-7-8 4 1 7 4 7 8z', '#7db57a');
    f(c, 'M-6-10l3 3 3-5 3 5 3-3c1 7-1 12-6 12s-7-5-6-12z', '#dd5f93');
  },

  // ── Patrias ──
  bandera(c, t) {
    c.transform(1, 0.1 * sin(t * 3), 0, 1, 0, 0);
    f(c, 'M-11-10h22v3h-22zM-11 4h22v3h-22z', '#1f4fc4');
    f(c, 'M-11-7h22v2.5h-22zM-11 1.5h22V4h-22z', '#ffffff');
    f(c, 'M-11-4.5h22v6h-22z', '#d4212d');
    l(c, 'M-11-10h22V7h-22z', '#8fa3cc', 0.6);
  },
  farol(c, t) {
    c.rotate(0.12 * sin(t * 1.2));
    f(c, circulo(0, 0, 12), `rgb(255 205 90 / ${0.18 + 0.08 * sin(t * 5)})`);
    l(c, 'M0-12v4', '#6b4a2b', 1.2);
    f(c, 'M-5-8H5l3 5v7l-3 5H-5l-3-5v-7z', '#d4212d');
    f(c, 'M-5-4H5v9H-5z', '#ffdb7a');
    l(c, 'M0-4v9M-5 0H5', '#1f4fc4', 1.5);
  },
  carreta(c, t) {
    c.rotate(t * 0.6);
    f(c, circulo(0, 0, 12), '#d4212d');
    f(c, circulo(0, 0, 10), '#f7b52c');
    petalos(c, 8, 'M0-2C-3-5-2-9 0-10 2-9 3-5 0-2z', '#1f4fc4');
    petalos(c, 8, 'M0-4l-1 4h2z', '#ffffff');
    f(c, circulo(0, 0, 2.5), '#d4212d');
  },
  tricolor(c, t) {
    c.scale(1, 0.25 + 0.75 * abs(cos(t * 2.2)));
    f(c, 'M-9-6H9v4H-9z', '#6e97ff');
    f(c, 'M-9-2H9v4H-9z', '#ffffff');
    f(c, 'M-9 2H9v4H-9z', '#ff5a64');
  },
  trompo(c, t) {
    c.rotate(0.18 * sin(t * 3));
    l(c, 'M0-12v4M0 9v3', '#6b4a2b', 1.8);
    f(c, 'M-9-6C-9-10 9-10 9-6 9 0 3 5 0 10-3 5-9 0-9-6z', '#1f4fc4');
    f(c, 'M-9-5H9C8.5-3 8-1.5 7 0H-7C-8-1.5-8.5-3-9-5z', '#d4212d');
    l(c, `M${-4 + 3 * sin(t * 9)}-5l1 5`, '#ffffff', 1.5);
  },

  // ── Halloween ──
  arana(c, t) {
    const p = sin(t * 5);
    l(
      c,
      `M-4 0l-6 ${-4 + p}-1 6M-4 3l-7 ${-1 - p} 0 6M4 0l6 ${-4 - p} 1 6M4 3l7 ${-1 + p} 0 6`,
      '#7d52b8',
      1.5,
    );
    f(c, circulo(0, 3, 6) + circulo(0, -4, 3.5), '#5b3a86');
    f(c, circulo(-1.4, -4, 1) + circulo(1.4, -4, 1), '#ffd23f');
  },
  murcielago(c, t) {
    parte(
      c,
      () => c.scale(1, 0.55 + 0.55 * sin(t * 9)),
      () =>
        f(
          c,
          'M0-1C-3-8-9-9-13-6c2 1 2 3 1 5 3-1 4 0 5 2 2-2 4-1 7 3 3-4 5-5 7-3 1-2 2-3 5-2-1-2-1-4 1-5-4-3-10-2-13 5z',
          '#6a3fa0',
        ),
    );
    f(c, 'M-3-6l1.5 2h3L3-6l.5 6c0 4-1.5 6-3.5 6S-3.5 4-3.5 0z', '#4c2a78');
    f(c, circulo(-1.3, -1, 0.9) + circulo(1.3, -1, 0.9), '#ffd23f');
  },
  fantasma(c, t) {
    c.rotate(0.06 * sin(t * 2));
    f(c, 'M-10 14V-1a10 11 0 0 1 20 0v15l-5-3-5 3-5-3z', '#fdfbff');
    l(c, 'M-10 14V-1a10 11 0 0 1 20 0v15', '#a48fc7', 1.2);
    const m = 1.2 * sin(t * 1.3);
    f(c, circulo(-3.5 + m, -4, 1.8) + circulo(3.5 + m, -4, 1.8), '#3a2358');
    f(c, circulo(m, 1, 1.6), '#3a2358');
  },
  calabaza(c, t) {
    c.rotate(0.12 * sin(t * 2.5));
    l(c, 'M0-7c0-3 1-4 3-5', '#5c8a3a', 2.5);
    f(c, 'M-5-7c-9 0-9 17 0 17h10c9 0 9-17 0-17z', '#f08a24');
    l(c, 'M-5-7c-9 0-9 17 0 17h10c9 0 9-17 0-17z', '#7a3410', 1.1);
    l(c, 'M-4-7c-4 4-4 13 0 17M4-7c4 4 4 13 0 17', '#c9641280', 1.2);
    const luz = `rgb(255 ${Math.round(215 + 30 * sin(t * 7))} 100)`;
    f(c, 'M-6-1l2.5-4 2.5 4zM1-1l2.5-4L6-1zM-6 3l3 1.5L-1 3l2 1.5L3 3l3 0c-1 5-11 5-12 0z', luz);
  },
  ojos(c, t) {
    f(c, 'M-12 0a12 9 0 0 1 24 0 12 9 0 0 1-24 0z', '#2a1840');
    const abre = sin(t * 1.1) > 0.96 ? 0.1 : 1;
    parte(
      c,
      () => c.scale(1, abre),
      () => {
        f(c, 'M-9-2c3-4 6-2 7 2-3 2-6 2-7-2zM9-2c-3-4-6-2-7 2 3 2 6 2 7-2z', '#ffb020');
        const m = sin(t * 0.9);
        f(c, circulo(-5 + m, -1, 1.2) + circulo(5 + m, -1, 1.2), '#2a1840');
      },
    );
  },

  // ── Fútbol ──
  bufanda(c, t) {
    c.transform(1, 0, 0.12 * sin(t * 2.3), 1, 0, 0);
    f(c, 'M-6-11H6V9H-6z', '#2f9a45');
    f(c, 'M-6-7H6v3H-6zM-6 0H6v3H-6z', '#ffffff');
    l(c, 'M-5 9v3M-2 9v3M1 9v3M4 9v3', '#2f9a45', 1.4);
  },
  balon(c) {
    f(c, circulo(0, 0, 11), '#ffffff');
    f(c, 'M0-5l4.8 3.5L3 4h-6l-1.8-5.5z', '#22302a');
    petalos(c, 5, 'M-3-10.5h6L1.5-8h-3z', '#22302a');
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      l(c, 'M0-5v-3', '#22302a', 1);
    }
    l(c, circulo(0, 0, 11), '#22302a', 1);
  },
  trofeo(c, t) {
    l(c, 'M-7-9h-4c0 6 3 8 6 8M7-9h4c0 6-3 8-6 8', '#d9a21f', 1.8);
    f(c, 'M-7-12H7c0 9-3 14-7 14s-7-5-7-14zM-1.5 2h3v6h-3zM-6 8H6v5H-6z', '#f2c230');
    c.globalAlpha *= 0.5 + 0.5 * sin(t * 2);
    l(c, 'M-4-9c0 4 1 6 2 8', '#fff6cf', 1.8);
  },
  papelCancha: papel('#ffffff', '#ffe27a'),
  tarjeta(c, t) {
    const v = cos(t * 1.3);
    c.rotate(0.15);
    c.scale(0.15 + 0.85 * abs(v), 1);
    f(c, 'M-6-9H6V9H-6z', v > 0 ? '#f7cf2e' : '#d8342f');
  },

  // ── Black Friday ──
  etiqueta(c, t) {
    c.rotate(0.12 * sin(t * 2));
    l(c, 'M0-12v5', '#c9973a', 1.2);
    f(c, 'M0-9l7 6V11H-7V-3z', '#e4b65c');
    f(c, circulo(0, -4, 1.6), '#1b1815');
    l(c, 'M-3 7 3 0', '#1b1815', 1.5);
    f(c, circulo(-2.5, 1, 1.4) + circulo(2.5, 6, 1.4), '#1b1815');
  },
  destello(c, t) {
    const k = 0.4 + 0.6 * abs(sin(t * 1.6));
    c.scale(k, k);
    f(c, 'M0-12 1.5-1.5 12 0 1.5 1.5 0 12-1.5 1.5-12 0-1.5-1.5z', '#d9a840');
  },
  bolsa(c, t) {
    c.rotate(0.05 * sin(t * 2.2));
    l(c, 'M-4-5c0-9 8-9 8 0', '#c9973a', 1.8);
    f(c, 'M-9-6H9l1.5 20h-21z', '#26211c');
    l(c, 'M-9-6H9l1.5 20h-21z', '#c9973a', 1.1);
    l(c, 'M-3 7 3-1', '#e4b65c', 1.6);
    l(c, circulo(-3, 0, 1.3) + circulo(3, 6, 1.3), '#e4b65c', 1.3);
  },
  porciento(c, t) {
    c.rotate(0.35 * sin(t * 1.5));
    l(c, 'M-6 8 6-8', '#1b1815', 2.6);
    l(c, circulo(-5, -5, 3.2) + circulo(5, 5, 3.2), '#1b1815', 2.4);
  },
  rayo(c, t) {
    c.globalAlpha *= sin(t * 4) > -0.6 ? 1 : 0.3;
    f(c, 'M3-12-7 2h6l-3 10L8-3H1z', '#e8b23c');
  },

  // ── Secciones de la tienda ──
  gas(c) {
    f(c, circulo(0, 0, 8), '#ffffff44');
    l(c, circulo(0, 0, 8), '#d9a13a', 1.4);
    l(c, 'M-4-2a4 4 0 0 1 3-3', '#fff', 1.4);
  },
  uvas(c, t) {
    c.rotate(0.12 * sin(t * 1.5));
    l(c, 'M0-7c0-3 1-4 3-5', '#6d7a3a', 1.8);
    f(c, 'M1-8c4-4 8-3 9-1-3 3-6 4-9 1z', '#7f9a4a');
    for (const [x, y] of [
      [-6, -4],
      [0, -5],
      [6, -4],
      [-3, 1],
      [3, 1],
      [0, 7],
    ] as const) {
      f(c, circulo(x, y, 3.6), '#8a2f52');
      f(c, circulo(x - 1, y - 1, 1), '#d98bab');
    }
  },
  papita(c) {
    f(c, 'M-11 0C-10-9 6-11 11-4 13 4 3 10-4 8-9 7-12 4-11 0z', '#f0b84a');
    l(c, 'M-6-1C-3-6 4-7 8-3M-5 4c4 1 8-1 10-4', '#d08e24', 1.3);
  },
  refresco(c) {
    f(c, circulo(0, 0, 8), '#7fd4e855');
    l(c, circulo(0, 0, 8), '#2486a6', 1.4);
    l(c, 'M-4-2a4 4 0 0 1 3-3', '#ffffff', 1.4);
  },
  pan(c, t) {
    parte(
      c,
      () => c.translate(0, -3),
      () => vapor(c, t, 1),
    );
    f(c, 'M-12 4C-13-7 13-7 12 4c0 5-24 5-24 0z', '#c98740');
    l(c, 'M-6-3l3 5M-1-4l3 5M4-3l3 5', '#f3d29a', 1.9);
  },
  cafe(c, t) {
    c.rotate(t * 0.3);
    f(c, 'M-10 0a10 7 0 0 1 20 0 10 7 0 0 1-20 0z', '#6b4226');
    l(c, 'M-9 0c5-4 8 4 18 0', '#c99a6a', 1.5);
  },
} satisfies Record<string, Pincel>;

export type Forma = keyof typeof formas;
