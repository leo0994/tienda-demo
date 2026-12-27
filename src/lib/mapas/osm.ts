/**
 * Proveedor OpenStreetMap: Leaflet para el mapa y Nominatim para buscar
 * direcciones. Respeta la política de uso de OSM: atribución visible,
 * búsquedas limitadas a Costa Rica y con caché (ADR-0005).
 */
import type { Coordenadas } from '@/lib/modelo';
import type { ProveedorMapas, ResultadoDireccion } from './tipos';

const cache = new Map<string, ResultadoDireccion[]>();

export const osm: ProveedorMapas = {
  async mostrarMapa(elemento, { centro, pin, alCambiar, soloLectura = false, radioKm, zoom = 16 }) {
    // Leaflet se carga solo cuando hace falta un mapa (pesa ~40 KB).
    const L = (await import('leaflet')).default;
    await import('leaflet/dist/leaflet.css');

    const mapa = L.map(elemento, {
      center: [centro.lat, centro.lng],
      zoom,
      dragging: !soloLectura,
      scrollWheelZoom: !soloLectura,
      attributionControl: true,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);

    // Pin propio en SVG: no depende de las imágenes de Leaflet.
    const icono = L.divIcon({
      className: 'pin-mapa',
      html: '<svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true"><path d="M18 47S2 29 2 18a16 16 0 0 1 32 0c0 11-16 29-16 29z" fill="#c2a35a" stroke="#0d0907" stroke-width="2.5"/><circle cx="18" cy="18" r="6" fill="#0d0907"/></svg>',
      iconSize: [36, 48],
      iconAnchor: [18, 47],
    });
    const inicio = pin ?? centro;
    const marcador = L.marker([inicio.lat, inicio.lng], {
      icon: icono,
      draggable: !soloLectura,
    }).addTo(mapa);

    const circulo =
      radioKm === undefined
        ? null
        : L.circle([centro.lat, centro.lng], {
            radius: radioKm * 1000,
            color: '#0d0907',
            weight: 2,
            dashArray: '6 6',
            fillColor: '#c2a35a',
            fillOpacity: 0.18,
          }).addTo(mapa);

    const avisar = (p: Coordenadas) => alCambiar?.(p);
    if (!soloLectura) {
      marcador.on('dragend', () => {
        const { lat, lng } = marcador.getLatLng();
        avisar({ lat, lng });
      });
      mapa.on('click', (e) => {
        marcador.setLatLng(e.latlng);
        avisar({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    return {
      moverA(punto, zoom = 17) {
        marcador.setLatLng([punto.lat, punto.lng]);
        mapa.setView([punto.lat, punto.lng], zoom);
      },
      cambiarRadio(km) {
        circulo?.setRadius(km * 1000);
      },
      destruir() {
        mapa.remove();
      },
    };
  },

  async buscarDireccion(texto, idioma) {
    const clave = `${idioma}:${texto.trim().toLowerCase()}`;
    const guardado = cache.get(clave);
    if (guardado) return guardado;
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({
      q: texto,
      format: 'jsonv2',
      countrycodes: 'cr',
      limit: '5',
      'accept-language': idioma,
    }).toString();
    const respuesta = await fetch(url);
    if (!respuesta.ok) return [];
    const datos = (await respuesta.json()) as { display_name: string; lat: string; lon: string }[];
    const resultados = datos.map((d) => ({
      nombre: d.display_name,
      ubicacion: { lat: Number(d.lat), lng: Number(d.lon) },
    }));
    cache.set(clave, resultados);
    return resultados;
  },
};
