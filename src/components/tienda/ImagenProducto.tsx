/**
 * Imagen provisional de un producto, generada con SVG mientras no haya
 * foto real (alcance.md: "imágenes provisionales generadas"). El envase
 * depende de la sección y el tono del nombre, así que cada producto se
 * ve distinto pero siempre igual entre visitas.
 *
 * El fondo es neutro y sale del modo activo: el color lo pone el envase.
 */
import type { Producto } from '@/lib/modelo';

interface Props {
  producto: Pick<Producto, 'id' | 'marca' | 'seccionIds' | 'imagen'> &
    Partial<Pick<Producto, 'presentaciones'>>;
  alt: string;
  class?: string;
}

interface Envase {
  /** Tonos posibles del envase. */
  tonos: string[];
  cuerpo: string;
  tapa?: string;
  etiqueta?: string;
  /** Trazos claros encima: cortes del pan, doblez de la bolsa… */
  lineas?: string;
}

const envases: Record<string, Envase> = {
  licores: {
    tonos: ['#8a5a2b', '#5f3a22', '#a9793a', '#49604f'],
    cuerpo: 'M88 42h24v28c15 4 26 11 26 27v60a9 9 0 0 1-9 9H71a9 9 0 0 1-9-9V97c0-16 11-23 26-27z',
    tapa: 'M86 28h28v18H86z',
    etiqueta: 'M62 106h76v36H62z',
  },
  cervezas: {
    tonos: ['#b98a35', '#4f6b52', '#35566b', '#8c4a34'],
    cuerpo: 'M70 48l8-10h44l8 10v104l-8 12H78l-8-12z',
    tapa: 'M78 32h44v7H78z',
    etiqueta: 'M70 74h60v50H70z',
  },
  vinos: {
    tonos: ['#5c2130', '#3d4a35', '#74394a', '#4a2433'],
    cuerpo: 'M91 40h18v30c0 10 17 13 17 32v56a8 8 0 0 1-8 8H82a8 8 0 0 1-8-8v-56c0-19 17-22 17-32z',
    tapa: 'M90 24h20v30H90z',
    etiqueta: 'M74 112h52v36H74z',
  },
  snacks: {
    tonos: ['#b5532f', '#c08a34', '#7a5a3c', '#8c3d3a'],
    cuerpo: 'M62 38h76l-4 12 6 14v74l-6 14 4 12H62l4-12-6-14V64l6-14z',
    etiqueta: 'M60 84h80v36H60z',
    lineas: 'M66 50h68M66 152h68',
  },
  refrescos: {
    tonos: ['#2f6f86', '#8c3d3a', '#4f7a58', '#a8683a'],
    cuerpo:
      'M91 42h18c2 16 18 20 18 40v10c-4 6-4 10 0 16v50a8 8 0 0 1-8 8H81a8 8 0 0 1-8-8v-50c4-6 4-10 0-16V82c0-20 16-24 18-40z',
    tapa: 'M89 28h22v12H89z',
    etiqueta: 'M75 108h50v32H75z',
  },
  panaderia: {
    tonos: ['#b0783c', '#99622e', '#c08d52'],
    cuerpo: 'M36 142c0-32 24-48 64-48s64 16 64 48v10a12 12 0 0 1-12 12H48a12 12 0 0 1-12-12z',
    lineas: 'M70 110l10 22M97 106l10 22M124 108l10 22',
  },
  abarrotes: {
    tonos: ['#5d7050', '#6b7078', '#94744a', '#4d6470'],
    cuerpo: 'M62 58h76v98a10 10 0 0 1-10 10H72a10 10 0 0 1-10-10z',
    tapa: 'M68 40h64l6 20H62z',
    etiqueta: 'M62 88h76v42H62z',
  },
};

/** Cerveza en botella: la usa el producto cuya primera presentación lo dice. */
const cervezaEnBotella: Envase = {
  tonos: ['#7a4a22', '#4f6b52', '#8a5a2b', '#5f3a22'],
  cuerpo: 'M92 34h16v30c2 12 16 16 16 34v60a8 8 0 0 1-8 8H84a8 8 0 0 1-8-8V98c0-18 14-22 16-34z',
  tapa: 'M90 26h20v10H90z',
  etiqueta: 'M76 106h48v36H76z',
};

function envaseDe({ seccionIds, presentaciones }: Props['producto']): Envase {
  const seccion = seccionIds[0] ?? '';
  if (seccion === 'cervezas' && presentaciones?.[0]?.nombre.es.startsWith('Botella'))
    return cervezaEnBotella;
  return envases[seccion] ?? envases.abarrotes!;
}

/** Número estable a partir de un texto, para variar el tono. */
function semilla(texto: string): number {
  return [...texto].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
}

export default function ImagenProducto({ producto, alt, class: clase }: Props) {
  if (producto.imagen) {
    return <img src={producto.imagen} alt={alt} class={clase} loading="lazy" decoding="async" />;
  }
  const { tonos, cuerpo, tapa, etiqueta, lineas } = envaseDe(producto);
  const tono = producto.marca ? tonos[semilla(producto.id) % tonos.length]! : tonos[0]!;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={alt} class={clase}>
      <rect width="200" height="200" style="fill:var(--superficie-hundida)" />
      <ellipse cx="100" cy="167" rx="52" ry="5" fill="#000" opacity="0.1" />
      <path d={cuerpo} fill={tono} />
      {tapa && <path d={tapa} fill={tono} />}
      {tapa && <path d={tapa} fill="#000" opacity="0.28" />}
      {etiqueta && <path d={etiqueta} fill="#f6f0e4" />}
      {lineas && (
        <path
          d={lineas}
          fill="none"
          stroke="#fff"
          stroke-opacity="0.45"
          stroke-width="4"
          stroke-linecap="round"
        />
      )}
      {etiqueta && producto.marca && (
        <text
          x="100"
          y={centroEtiqueta(etiqueta) + 8}
          text-anchor="middle"
          fill={tono}
          font-family="'Barlow Condensed', sans-serif"
          font-weight="700"
          font-size="24"
        >
          {producto.marca.charAt(0).toUpperCase()}
        </text>
      )}
    </svg>
  );
}

/** Centro vertical de una etiqueta "M x y h… v alto …". */
function centroEtiqueta(d: string): number {
  const [, y = 0] = d.match(/M\d+ (\d+)/)?.map(Number) ?? [];
  const alto = Number(d.match(/v(\d+)/)?.[1] ?? 0);
  return y + alto / 2;
}
