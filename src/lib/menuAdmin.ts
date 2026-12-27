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
];
