/**
 * Menú del panel (wireframes Admin*). El orden es el del menú lateral.
 * `movil` marca las 3 que van en la barra inferior del celular; el
 * resto queda en "Más".
 */
import type { ClaveUI } from '@/i18n/ui';

export interface OpcionMenu {
  id: string;
  ruta: string; // relativa a /{idioma}/admin/
  clave: ClaveUI;
  icono: string; // trazo SVG 24×24
  movil?: boolean;
}

export const menuAdmin: OpcionMenu[] = [
  {
    id: 'pedidos',
    ruta: '',
    clave: 'admin.menu.pedidos',
    icono: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
    movil: true,
  },
  {
    id: 'resumen',
    ruta: 'resumen/',
    clave: 'admin.menu.resumen',
    icono: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    movil: true,
  },
  {
    id: 'productos',
    ruta: 'productos/',
    clave: 'admin.menu.productos',
    icono: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
    movil: true,
  },
  {
    id: 'secciones',
    ruta: 'secciones/',
    clave: 'admin.menu.secciones',
    icono: 'M4 6h16M4 12h16M4 18h10',
  },
  {
    id: 'contenido',
    ruta: 'contenido/',
    clave: 'admin.menu.contenido',
    icono: 'M4 4h16v16H4zM4 9h16M9 9v11',
  },
  {
    id: 'anuncios',
    ruta: 'anuncios/',
    clave: 'admin.menu.anuncios',
    icono: 'M4 6h16v12H4zM10 9l5 3-5 3z',
  },
  {
    id: 'temas',
    ruta: 'temas/',
    clave: 'admin.menu.temas',
    icono:
      'M12 3a9 9 0 1 0 9 9c0-1.5-1.5-2-3-2h-2a2 2 0 0 1-2-2V6c0-1.5-.5-3-2-3zM7.5 12h.01M12 7.5h.01M16.5 12h.01',
  },
  {
    id: 'entregas',
    ruta: 'entregas/',
    clave: 'admin.menu.entregas',
    icono: 'M5.5 17a3 3 0 1 0 0 .1M18.5 17a3 3 0 1 0 0 .1M8.5 17h6l2-6h-4l-2 3H6M14 7h3l1.5 4',
  },
  {
    id: 'usuarios',
    ruta: 'usuarios/',
    clave: 'admin.menu.usuarios',
    icono:
      'M16 20v-1a4 4 0 0 0-8 0v1M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 20v-1a3 3 0 0 0-2-2.8M17 4.2a3 3 0 0 1 0 5.6',
  },
];
