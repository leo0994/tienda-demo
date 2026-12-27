/**
 * Interfaz del proveedor de mapas (ADR-0005). La demo usa OpenStreetMap;
 * una instalación real puede agregar otra implementación (Google Maps)
 * sin tocar los componentes.
 */
import type { Coordenadas } from '@/lib/modelo';

export interface ResultadoDireccion {
  nombre: string;
  ubicacion: Coordenadas;
}

export interface MapaControlado {
  /** Mueve el mapa y el pin a un punto. */
  moverA(punto: Coordenadas, zoom?: number): void;
  /** Cambia el radio del círculo de cobertura, si hay uno. */
  cambiarRadio?(km: number): void;
  destruir(): void;
}

export interface OpcionesMapa {
  centro: Coordenadas;
  /** Punto inicial del pin; si falta, se usa el centro. */
  pin?: Coordenadas;
  /** Se llama cuando el usuario arrastra el pin o toca el mapa. */
  alCambiar?: (punto: Coordenadas) => void;
  /** Sin interacción: solo mostrar (seguimiento, repartidor). */
  soloLectura?: boolean;
  /** Dibuja un círculo de cobertura alrededor del centro, en km. */
  radioKm?: number;
  /** Zoom inicial (por defecto 16). */
  zoom?: number;
}

export interface ProveedorMapas {
  mostrarMapa(elemento: HTMLElement, opciones: OpcionesMapa): Promise<MapaControlado>;
  buscarDireccion(texto: string, idioma: 'es' | 'en'): Promise<ResultadoDireccion[]>;
}
