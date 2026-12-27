/** Mapa para marcar la ubicación de entrega, con buscador y "usar mi ubicación". */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Idioma } from '@/i18n/ui';
import { usarTraducciones } from '@/i18n/utils';
import { mapas, type Coordenadas, type MapaControlado, type ResultadoDireccion } from '@/lib/mapas';

interface Props {
  idioma: Idioma;
  centro: Coordenadas;
  valor: Coordenadas | null;
  alCambiar: (punto: Coordenadas) => void;
}

export default function MapaUbicacion({ idioma, centro, valor, alCambiar }: Props) {
  const t = usarTraducciones(idioma);
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaControlado | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<ResultadoDireccion[]>([]);
  const [aviso, setAviso] = useState('');
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    let vivo = true;
    void mapas
      .mostrarMapa(contenedor.current!, { centro, pin: valor ?? centro, alCambiar })
      .then((m) => {
        if (vivo) mapa.current = m;
        else m.destruir();
      });
    return () => {
      vivo = false;
      mapa.current?.destruir();
    };
    // El mapa se crea una sola vez; los cambios llegan por moverA.
  }, []);

  function mover(punto: Coordenadas) {
    mapa.current?.moverA(punto);
    alCambiar(punto);
  }

  function usarMiUbicacion() {
    setAviso('');
    navigator.geolocation?.getCurrentPosition(
      (pos) => mover({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setAviso(t('checkout.mapa.sinPermiso')),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function buscar(evento: Event) {
    evento.preventDefault();
    if (busqueda.trim().length < 3) return;
    setBuscando(true);
    try {
      setResultados(await mapas.buscarDireccion(busqueda, idioma));
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div class="mapa-ubicacion">
      <form class="mapa-ubicacion__buscar" onSubmit={buscar} role="search">
        <label class="solo-lectores" for="buscar-direccion">
          {t('checkout.mapa.buscar')}
        </label>
        <input
          id="buscar-direccion"
          type="search"
          value={busqueda}
          placeholder={t('checkout.mapa.buscar')}
          onInput={(e) => setBusqueda(e.currentTarget.value)}
        />
        <button type="submit" class="boton-borde" disabled={buscando}>
          {t('tienda.buscar.boton')}
        </button>
      </form>
      {resultados.length > 0 && (
        <ul class="mapa-ubicacion__resultados" role="list">
          {resultados.map((r) => (
            <li key={r.nombre}>
              <button
                type="button"
                onClick={() => {
                  mover(r.ubicacion);
                  setResultados([]);
                }}
              >
                {r.nombre}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        ref={contenedor}
        class="mapa-ubicacion__mapa"
        role="application"
        aria-label={t('checkout.mapa.etiqueta')}
      />
      <div class="mapa-ubicacion__pie">
        <p>{t('checkout.mapa.ayuda')}</p>
        <button type="button" class="enlace-boton" onClick={usarMiUbicacion}>
          {t('checkout.mapa.miUbicacion')}
        </button>
      </div>
      {aviso && (
        <p class="aviso-envio" role="alert">
          {aviso}
        </p>
      )}
    </div>
  );
}
