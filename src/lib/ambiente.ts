/**
 * El ambiente del tema: copos, hojas, papelillos… que flotan despacio
 * detrás de toda la tienda, para que la vida no se quede en el banner.
 *
 *  - Un solo <canvas> fijo, detrás del contenido y sin capturar toques.
 *  - Donde hay texto, las formas se desvanecen: nada se mueve tras las letras.
 *  - Se detiene con la pestaña oculta y no corre con "reducir movimiento".
 */
import { definiciones } from '@/temas/registro';
import type { Ambiente } from '@/temas/tipos';

const clasico: Ambiente = {
  forma: 'burbuja',
  sube: true,
  colores: ['#e8a93a', '#e07a45', '#3fa7a3'],
};
const porTema = new Map<string, Ambiente>(definiciones.map((d) => [d.id, d.ambiente]));

interface Pieza {
  x: number;
  y: number;
  /** Cercanía de 0 a 1: lo cercano es más grande, rápido y se mueve más al bajar. */
  z: number;
  fase: number;
  giro: number;
  color: string;
  alfa: number;
}

type Pincel = (c: CanvasRenderingContext2D, r: number, t: number) => void;

const TAU = Math.PI * 2;
/** Cada forma se dibuja centrada en 0,0 con "radio" r. */
const formas: Record<Ambiente['forma'], Pincel> = {
  copo(c, r) {
    c.lineWidth = Math.max(1, r * 0.16);
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      c.moveTo(0, 0);
      c.lineTo(0, -r);
      c.moveTo(-r * 0.28, -r * 0.82);
      c.lineTo(0, -r * 0.55);
      c.lineTo(r * 0.28, -r * 0.82);
    }
    c.stroke();
  },
  hoja(c, r, t) {
    c.scale(0.45 + 0.55 * Math.abs(Math.cos(t * 0.9)), 1);
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.95, -r * 0.1, 0, r);
    c.quadraticCurveTo(-r * 0.95, -r * 0.1, 0, -r);
    c.fill();
  },
  papelillo(c, r, t) {
    c.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(t * 1.7)));
    c.fillRect(-r * 0.75, -r * 0.45, r * 1.5, r * 0.9);
  },
  corazon(c, r) {
    c.beginPath();
    c.moveTo(0, r * 0.85);
    c.bezierCurveTo(-r * 1.5, -r * 0.25, -r * 0.6, -r * 1.15, 0, -r * 0.35);
    c.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.5, -r * 0.25, 0, r * 0.85);
    c.fill();
  },
  petalo(c, r, t) {
    c.scale(0.5 + 0.5 * Math.abs(Math.cos(t)), 1);
    c.beginPath();
    c.moveTo(0, r);
    c.bezierCurveTo(-r, r * 0.2, -r * 0.7, -r, 0, -r * 0.72);
    c.bezierCurveTo(r * 0.7, -r, r, r * 0.2, 0, r);
    c.fill();
  },
  brasa(c, r, t) {
    c.globalAlpha *= 0.6 + 0.4 * Math.sin(t * 5);
    c.beginPath();
    c.arc(0, 0, r * 0.38, 0, TAU);
    c.fill();
    c.globalAlpha *= 0.3;
    c.beginPath();
    c.arc(0, 0, r * 0.9, 0, TAU);
    c.fill();
  },
  burbuja(c, r) {
    c.lineWidth = Math.max(1, r * 0.13);
    c.beginPath();
    c.arc(0, 0, r * 0.8, 0, TAU);
    c.stroke();
    c.globalAlpha *= 0.3;
    c.fill();
    c.globalAlpha /= 0.3;
    c.beginPath();
    c.arc(0, 0, r * 0.5, Math.PI * 1.1, Math.PI * 1.5);
    c.stroke();
  },
  destello(c, r, t) {
    const k = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6));
    c.globalAlpha *= k;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4);
      c.moveTo(0, -r * 1.15 * k);
      c.quadraticCurveTo(r * 0.1, -r * 0.1, r * 1.15 * k, 0);
      c.quadraticCurveTo(r * 0.1, -r * 0.1, 0, -r * 1.15 * k);
    }
    c.arc(0, 0, r * 0.22, 0, TAU);
    c.fill();
  },
};

// Lo que no se debe tapar. Solo cuenta lo que está en pantalla.
const TEXTOS =
  'main :is(h1,h2,h3,p,label,legend,dt,dd,.precio,.migas,.tarjeta-seccion__nombre,.bloque__cabecera a)';

export function iniciarAmbiente(lienzo: HTMLCanvasElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = lienzo.getContext('2d');
  if (!c) return;
  const raiz = document.documentElement;
  let ancho = 0;
  let alto = 0;
  let ambiente = clasico;
  let piezas: Pieza[] = [];
  let zonas: DOMRect[] = [];
  let cuadro = 0;
  let antes = 0;
  let zonasEn = 0;
  let scroll = scrollY;

  const nueva = (): Pieza => ({
    x: Math.random() * ancho,
    y: Math.random() * alto,
    z: Math.random(),
    fase: Math.random() * TAU,
    giro: (Math.random() - 0.5) * 0.8,
    color: ambiente.colores[Math.floor(Math.random() * ambiente.colores.length)]!,
    alfa: 0,
  });

  function medir() {
    const dpr = Math.min(devicePixelRatio, 1.5);
    ancho = innerWidth;
    alto = innerHeight;
    lienzo.width = ancho * dpr;
    lienzo.height = alto * dpr;
    c!.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Una por cada 45 000 px²: unas 24 en computadora y 9 en celular
    const n = Math.min(30, Math.max(9, Math.round((ancho * alto) / 45_000)));
    piezas = Array.from({ length: n }, nueva);
  }

  function leerTema() {
    ambiente = porTema.get(raiz.dataset.temporada ?? '') ?? clasico;
    piezas = piezas.map(nueva);
  }

  function leerZonas() {
    zonas = [...document.querySelectorAll(TEXTOS)]
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.bottom > 0 && r.top < alto);
  }

  function pintar(ahora: number) {
    cuadro = requestAnimationFrame(pintar);
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    const t = ahora / 1000;
    if (ahora - zonasEn > 250) {
      zonasEn = ahora;
      leerZonas();
    }
    const bajo = scrollY - scroll;
    scroll = scrollY;
    c!.clearRect(0, 0, ancho, alto);
    for (const p of piezas) {
      const r = 6 + p.z * 9;
      p.y += (ambiente.sube ? -1 : 1) * (14 + p.z * 26) * dt - bajo * (0.15 + p.z * 0.35);
      p.x += Math.sin(t * 0.6 + p.fase) * (8 + p.z * 10) * dt;
      // Da la vuelta por el otro lado, sin aparecer de golpe
      if (p.y > alto + 24) p.y = -24;
      else if (p.y < -24) p.y = alto + 24;
      if (p.x > ancho + 24) p.x = -24;
      else if (p.x < -24) p.x = ancho + 24;
      const m = r + 10;
      const tapa = zonas.some(
        (z) => p.x > z.left - m && p.x < z.right + m && p.y > z.top - m && p.y < z.bottom + m,
      );
      p.alfa += ((tapa ? 0 : 0.42 + p.z * 0.3) - p.alfa) * Math.min(1, dt * (tapa ? 12 : 2));
      if (p.alfa < 0.01) continue;
      c!.save();
      c!.globalAlpha = p.alfa;
      c!.fillStyle = c!.strokeStyle = p.color;
      c!.translate(p.x, p.y);
      if (ambiente.forma !== 'corazon' && ambiente.forma !== 'burbuja')
        c!.rotate(p.fase + t * p.giro);
      formas[ambiente.forma](c!, r, t + p.fase);
      c!.restore();
    }
  }

  function correr() {
    cancelAnimationFrame(cuadro);
    if (document.visibilityState === 'visible') {
      antes = performance.now();
      cuadro = requestAnimationFrame(pintar);
    }
  }

  medir();
  leerTema();
  let anchoAntes = innerWidth;
  addEventListener('resize', () => {
    // En el celular la barra del navegador cambia el alto a cada rato
    if (innerWidth !== anchoAntes || innerHeight > alto + 120) medir();
    anchoAntes = innerWidth;
  });
  document.addEventListener('visibilitychange', correr);
  new MutationObserver(leerTema).observe(raiz, { attributeFilter: ['data-temporada'] });
  correr();
}
