/**
 * Imagen provisional de un producto, generada con SVG mientras no haya
 * foto real (alcance.md: "imágenes provisionales generadas"). El dibujo
 * depende de la sección y el tono del nombre, así que cada producto se
 * ve distinto pero siempre igual entre visitas.
 */
import type { Producto } from '@/lib/modelo';

interface Props {
  producto: Pick<Producto, 'id' | 'marca' | 'seccionIds' | 'imagen'>;
  alt: string;
  class?: string;
}

const estilos: Record<string, { fondo: string; tinta: string; dibujo: string }> = {
  licores: {
    fondo: '#2b1d14',
    tinta: '#c2a35a',
    // botella
    dibujo:
      'M88 30h24v26c0 6 14 14 14 32v76a8 8 0 0 1-8 8H82a8 8 0 0 1-8-8V88c0-18 14-26 14-32z M80 104h40v36H80z',
  },
  cervezas: {
    fondo: '#e8b54a',
    tinta: '#3b2509',
    // lata
    dibujo: 'M70 44q0-10 30-10t30 10v112q0 10-30 10t-30-10z M70 60h60 M70 140h60 M88 84h24v32H88z',
  },
  vinos: {
    fondo: '#5b1f2a',
    tinta: '#f0d9b5',
    // copa
    dibujo: 'M70 36h60q4 40-30 56-34-16-30-56z M100 92v58 M78 160h44 M72 56h56',
  },
  snacks: {
    fondo: '#d9481f',
    tinta: '#fff3d6',
    // bolsa
    dibujo:
      'M64 40l8-8h56l8 8-6 16 6 16v80l-8 8H72l-8-8V72l6-16z M82 98q18-20 36 0t-36 24 M64 56h72',
  },
  refrescos: {
    fondo: '#1f6f8b',
    tinta: '#e9f7fb',
    // botella plástica
    dibujo:
      'M90 30h20v14q16 10 16 30v8q-6 8 0 16v54a8 8 0 0 1-8 8H82a8 8 0 0 1-8-8V98q6-8 0-16v-8q0-20 16-30z M74 112h52',
  },
  panaderia: {
    fondo: '#b5762f',
    tinta: '#fff1dc',
    // pan
    dibujo:
      'M40 120q0-50 60-50t60 50v20a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z M72 92l10 24 M100 86v28 M128 92l-10 24',
  },
  abarrotes: {
    fondo: '#4f6b3a',
    tinta: '#eef5e4',
    // canasta
    dibujo: 'M44 86h112l-12 70H56z M70 86l18-36 M130 86l-18-36 M78 104v34 M100 104v34 M122 104v34',
  },
};

/** Número estable a partir de un texto, para variar el tono. */
function semilla(texto: string): number {
  return [...texto].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
}

export default function ImagenProducto({ producto, alt, class: clase }: Props) {
  if (producto.imagen) {
    return <img src={producto.imagen} alt={alt} class={clase} loading="lazy" decoding="async" />;
  }
  const estilo = estilos[producto.seccionIds[0] ?? ''] ?? estilos.abarrotes!;
  const giro = (semilla(producto.id) % 40) - 20;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={alt} class={clase}>
      <rect width="200" height="200" fill={estilo.fondo} />
      <circle cx="150" cy="40" r="70" fill={estilo.tinta} opacity="0.08" />
      <g
        transform={`rotate(${giro / 4} 100 100)`}
        fill="none"
        stroke={estilo.tinta}
        stroke-width="5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d={estilo.dibujo} />
      </g>
      <text
        x="100"
        y="190"
        text-anchor="middle"
        fill={estilo.tinta}
        font-family="'Barlow Condensed', sans-serif"
        font-weight="700"
        font-size="18"
        letter-spacing="2"
      >
        {producto.marca.toUpperCase()}
      </text>
    </svg>
  );
}
