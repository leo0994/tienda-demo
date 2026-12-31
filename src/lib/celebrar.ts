/**
 * La celebración de medianoche: fuegos y papelillo sobre toda la página por
 * unos segundos. No tapa clics y no aparece con "reducir movimiento".
 */
import { dibujar } from '@/lib/ambiente/formas';
import { Pirotecnia } from '@/lib/ambiente/pirotecnia';

const DURA = 9;

export function celebrar(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'celebracion';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.append(lienzo);
  const c = lienzo.getContext('2d')!;
  const dpr = Math.min(devicePixelRatio, 1.5);
  const ancho = innerWidth;
  const alto = innerHeight;
  lienzo.width = ancho * dpr;
  lienzo.height = alto * dpr;
  c.scale(dpr, dpr);
  const fuegos = new Pirotecnia({
    salida: () => [ancho * (0.1 + Math.random() * 0.8), alto],
    techo: () => alto * (0.12 + Math.random() * 0.35),
    tamano: ancho < 700 ? 0.8 : 1.25,
    cada: 0.45,
  });
  const papelillo = Array.from({ length: ancho < 700 ? 34 : 70 }, () => ({
    x: Math.random() * ancho,
    y: -Math.random() * alto * 1.2,
    v: 90 + Math.random() * 120,
    r: 9 + Math.random() * 9,
    fase: Math.random() * 100,
  }));
  const inicio = performance.now();
  let antes = inicio;
  const pintar = (ahora: number) => {
    const t = (ahora - inicio) / 1000;
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    if (t > DURA) return lienzo.remove();
    c.clearRect(0, 0, ancho, alto);
    lienzo.style.opacity = String(Math.min(1, (DURA - t) / 1.5));
    fuegos.pintar(c, dt);
    for (const p of papelillo) {
      p.y += p.v * dt;
      c.save();
      c.translate(p.x + Math.sin(t * 1.6 + p.fase) * 22, p.y);
      c.rotate(t * 0.8 + p.fase);
      c.scale(p.r / 12, p.r / 12);
      dibujar(c, 'confeti', t + p.fase);
      c.restore();
    }
    requestAnimationFrame(pintar);
  };
  requestAnimationFrame(pintar);
}
