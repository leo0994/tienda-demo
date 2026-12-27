import { osm } from './osm';
import type { ProveedorMapas } from './tipos';

/** PENDIENTE: elegir el proveedor desde config/tienda (Google Maps opcional). */
export const mapas: ProveedorMapas = osm;
export type { Coordenadas } from '@/lib/modelo';
export type { MapaControlado, ResultadoDireccion } from './tipos';
