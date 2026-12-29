/**
 * Imagen de un producto. Tres casos:
 *  - Producto de ejemplo: su render 3D con transparencia (scripts/productos)
 *    sobre un telón del color de la sección.
 *  - Foto subida por el comercio: se muestra tal cual.
 *  - Sin foto todavía: un envase dibujado con SVG según la sección.
 *
 * En el dibujo, el envase depende de la sección y el tono del nombre, así que
 * cada producto se ve distinto pero siempre igual entre visitas.
 *
 * El fondo toma un tinte de la sección (--tinte dice cuánto) y el envase
 * tiene vida propia: brillo en el vidrio, gas en las latas y vapor en el pan
 * (src/styles/animaciones.css).
 */
import type { Producto } from '@/lib/modelo';

interface Props {
  producto: Pick<Producto, 'id' | 'marca' | 'seccionIds' | 'imagen'> &
    Partial<Pick<Producto, 'presentaciones'>>;
  alt: string;
  class?: string;
  /** Ocupa media pantalla (ficha): pide la versión grande. */
  grande?: boolean;
}

interface Envase {
  /** Color de la sección, para el fondo. */
  fondo: string;
  /** Trazo del reflejo en el vidrio o el metal. */
  brillo?: string;
  /** Qué sale de arriba del envase. */
  sale?: 'gas' | 'vapor';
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
    fondo: '#f0a02c',
    tonos: ['#a8622a', '#7a4422', '#c98a35', '#4f7a5c'],
    brillo: 'M71 98v62',
    cuerpo: 'M88 42h24v28c15 4 26 11 26 27v60a9 9 0 0 1-9 9H71a9 9 0 0 1-9-9V97c0-16 11-23 26-27z',
    tapa: 'M86 28h28v18H86z',
    etiqueta: 'M62 106h76v36H62z',
  },
  cervezas: {
    fondo: '#f5c02e',
    tonos: ['#d99a2b', '#3f8a5c', '#2f7396', '#c2543a'],
    brillo: 'M77 52v96',
    sale: 'gas',
    cuerpo: 'M70 48l8-10h44l8 10v104l-8 12H78l-8-12z',
    tapa: 'M78 32h44v7H78z',
    etiqueta: 'M70 74h60v50H70z',
  },
  vinos: {
    fondo: '#d6456b',
    tonos: ['#7a2440', '#4a6338', '#9c3f5c', '#5f2438'],
    brillo: 'M81 100v56',
    cuerpo: 'M91 40h18v30c0 10 17 13 17 32v56a8 8 0 0 1-8 8H82a8 8 0 0 1-8-8v-56c0-19 17-22 17-32z',
    tapa: 'M90 24h20v30H90z',
    etiqueta: 'M74 112h52v36H74z',
  },
  snacks: {
    fondo: '#f2703a',
    tonos: ['#d85a2c', '#e0a02f', '#a86a34', '#b8403e'],
    brillo: 'M70 58v88',
    cuerpo: 'M62 38h76l-4 12 6 14v74l-6 14 4 12H62l4-12-6-14V64l6-14z',
    etiqueta: 'M60 84h80v36H60z',
    lineas: 'M66 50h68M66 152h68',
  },
  refrescos: {
    fondo: '#2fa9c9',
    tonos: ['#2486a6', '#c2453f', '#3f9a62', '#d9782f'],
    brillo: 'M80 92v68',
    sale: 'gas',
    cuerpo:
      'M91 42h18c2 16 18 20 18 40v10c-4 6-4 10 0 16v50a8 8 0 0 1-8 8H81a8 8 0 0 1-8-8v-50c4-6 4-10 0-16V82c0-20 16-24 18-40z',
    tapa: 'M89 28h22v12H89z',
    etiqueta: 'M75 108h50v32H75z',
  },
  panaderia: {
    fondo: '#e0953f',
    tonos: ['#c98740', '#b5722f', '#d99c55'],
    sale: 'vapor',
    cuerpo: 'M36 142c0-32 24-48 64-48s64 16 64 48v10a12 12 0 0 1-12 12H48a12 12 0 0 1-12-12z',
    lineas: 'M70 110l10 22M97 106l10 22M124 108l10 22',
  },
  abarrotes: {
    fondo: '#62ad58',
    tonos: ['#5f9150', '#5f7390', '#b58a45', '#45788a'],
    brillo: 'M70 66v84',
    cuerpo: 'M62 58h76v98a10 10 0 0 1-10 10H72a10 10 0 0 1-10-10z',
    tapa: 'M68 40h64l6 20H62z',
    etiqueta: 'M62 88h76v42H62z',
  },
};

/** Cerveza en botella: la usa el producto cuya primera presentación lo dice. */
const cervezaEnBotella: Envase = {
  fondo: '#f5c02e',
  tonos: ['#a8622a', '#3f8a5c', '#b8752e', '#7a4422'],
  brillo: 'M83 102v54',
  sale: 'gas',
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

/** Los tres productos que representan a cada sección: el del centro va primero. */
export const vitrina: Record<string, [string, string, string]> = {
  licores: ['whisky-roble-negro', 'tequila-sol-de-agave', 'ron-tucan-anejo'],
  cervezas: ['cerveza-quetzal-lager', 'cerveza-colibri-ipa', 'cerveza-trueno-pilsen'],
  vinos: ['vino-cerro-alto-reserva', 'vino-garza-blanca-rosado', 'espumante-burbuja'],
  snacks: ['papas-yiguirro-sal', 'nachos-zapote', 'gomitas-arcoiris'],
  refrescos: ['cola-chispa', 'naranja-chispa', 'hidratante-ola'],
  panaderia: ['cangrejos-horno', 'pan-cuadrado-horno', 'queque-seco-horno'],
  abarrotes: ['cafe-montana-molido', 'arroz-espiga', 'leche-pradera'],
};
const RENDERS = '/productos/';
const mini = (ruta: string) => ruta.replace('.webp', '-mini.webp');

function Render({
  ruta,
  alt,
  puesto,
  grande,
}: {
  ruta: string;
  alt: string;
  puesto?: string;
  grande?: boolean;
}) {
  return (
    <img
      src={mini(ruta)}
      srcset={`${mini(ruta)} 320w, ${ruta} 640w`}
      sizes={grande ? '(max-width: 900px) 92vw, 560px' : '(max-width: 640px) 45vw, 240px'}
      width={320}
      height={320}
      alt={alt}
      class={puesto && `foto__${puesto}`}
      loading="lazy"
      decoding="async"
    />
  );
}

export default function ImagenProducto({ producto, alt, class: clase, grande }: Props) {
  const trio = vitrina[producto.id];
  if (trio || producto.imagen?.startsWith(RENDERS)) {
    const tono = (envases[producto.seccionIds[0] ?? ''] ?? envases.abarrotes!).fondo;
    const desfase = (semilla(producto.id) % 60) / 10;
    return (
      <span
        class={`foto${trio ? ' foto--trio' : ''}${clase ? ` ${clase}` : ''}`}
        style={`--tono:${tono};--desfase:-${desfase}s${trio ? '' : `;--foto:url(${mini(producto.imagen!)})`}`}
      >
        {trio ? (
          <>
            <Render ruta={`${RENDERS}${trio[1]}.webp`} alt="" puesto="izq" />
            <Render ruta={`${RENDERS}${trio[2]}.webp`} alt="" puesto="der" />
            <Render ruta={`${RENDERS}${trio[0]}.webp`} alt={alt} puesto="centro" />
          </>
        ) : (
          <Render ruta={producto.imagen!} alt={alt} grande={grande} />
        )}
      </span>
    );
  }
  if (producto.imagen) {
    return <img src={producto.imagen} alt={alt} class={clase} loading="lazy" decoding="async" />;
  }
  const { fondo, tonos, cuerpo, tapa, etiqueta, lineas, brillo, sale } = envaseDe(producto);
  const n = semilla(producto.id);
  const tono = producto.marca ? tonos[n % tonos.length]! : tonos[0]!;
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={alt}
      class={`envase${clase ? ` ${clase}` : ''}`}
      // Cada uno arranca en otro momento: si no, todos brillan a la vez
      style={`--desfase:-${(n % 60) / 10}s`}
    >
      <rect
        width="200"
        height="200"
        style={`fill:color-mix(in srgb,${fondo} var(--tinte),var(--superficie))`}
      />
      <ellipse cx="100" cy="167" rx="52" ry="5" fill="#000" opacity="0.12" />
      {sale === 'gas' && (
        <g class="envase__gas" fill="none" stroke={tono} stroke-width="2.5">
          <circle cx="93" cy="24" r="4" />
          <circle cx="107" cy="24" r="3" />
          <circle cx="100" cy="24" r="5" />
        </g>
      )}
      {sale === 'vapor' && (
        <g class="envase__vapor" fill="none" stroke={tono} stroke-width="4" stroke-linecap="round">
          <path d="M78 64c-6-8 6-12 0-22" />
          <path d="M100 58c-6-8 6-12 0-22" />
          <path d="M122 64c-6-8 6-12 0-22" />
        </g>
      )}
      <g class="envase__cuerpo">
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
        {brillo && (
          <path
            class="envase__brillo"
            d={brillo}
            pathLength="100"
            stroke="#fff"
            stroke-width="5"
            stroke-linecap="round"
          />
        )}
      </g>
    </svg>
  );
}

/** Centro vertical de una etiqueta "M x y h… v alto …". */
function centroEtiqueta(d: string): number {
  const [, y = 0] = d.match(/M\d+ (\d+)/)?.map(Number) ?? [];
  const alto = Number(d.match(/v(\d+)/)?.[1] ?? 0);
  return y + alto / 2;
}
