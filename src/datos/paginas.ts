/**
 * Páginas de contenido de la tienda (Nosotros y políticas).
 * Son contenido del comercio, por eso van como { es, en } (ADR-0006).
 * PENDIENTE: editarlas desde el panel (Editor de contenido).
 *
 * En los textos, {tarifaBase}, {precioPorKm}, {radio}, {minimo} y
 * {gratis} se rellenan con la configuración de entregas.
 */
import type { TextoBilingue } from '@/i18n/utils';

export interface PaginaContenido {
  id: 'nosotros' | 'terminos' | 'privacidad' | 'entregas';
  titulo: TextoBilingue;
  parrafos: TextoBilingue[];
}

export const paginas: PaginaContenido[] = [
  {
    id: 'nosotros',
    titulo: { es: 'Nosotros', en: 'About us' },
    parrafos: [
      {
        es: 'Pulpería El Tico es una tienda ficticia creada para mostrar este proyecto: un mini súper y licorera de barrio que abre las 24 horas.',
        en: 'Pulpería El Tico is a fictional store created to showcase this project: a neighborhood convenience store and liquor shop open 24 hours.',
      },
      {
        es: 'La idea es la de cualquier pulpería: lo que te hace falta, a la vuelta de la esquina. La diferencia es que ahora lo pedís desde el celular y te lo lleva la moto de la tienda.',
        en: 'The idea is the same as any corner store: what you need, around the corner. The difference is that now you order from your phone and the store’s motorbike brings it to you.',
      },
      {
        es: 'Detrás de la demo hay un producto reutilizable: cada comercio tiene su propia instalación, con su nombre, su logo, sus productos y sus precios.',
        en: 'Behind the demo is a reusable product: each shop gets its own installation, with its own name, logo, products and prices.',
      },
    ],
  },
  {
    id: 'entregas',
    titulo: { es: 'Entregas', en: 'Delivery' },
    parrafos: [
      {
        es: 'Entregamos hasta {radio} km de la tienda, con las motos propias del comercio. Marcá en el mapa la entrada exacta y dejá señas para el repartidor.',
        en: 'We deliver up to {radio} km from the store, with the shop’s own motorbikes. Mark the exact entrance on the map and leave directions for the rider.',
      },
      {
        es: 'El envío cuesta {tarifaBase} más {precioPorKm} por kilómetro. La compra mínima para envío es {minimo}, y desde {gratis} el envío es gratis.',
        en: 'Delivery costs {tarifaBase} plus {precioPorKm} per kilometer. The minimum order for delivery is {minimo}, and delivery is free from {gratis}.',
      },
      {
        es: 'Si tu pedido lleva bebidas con alcohol, el repartidor te pide la cédula al entregar. Si no hay cédula, no se entrega el alcohol.',
        en: 'If your order contains alcoholic beverages, the rider will ask for your ID on delivery. Without an ID, the alcohol is not delivered.',
      },
      {
        es: 'También podés retirar en la tienda, sin costo: te avisamos cuando tu pedido esté listo.',
        en: 'You can also pick up in store at no cost: we will let you know when your order is ready.',
      },
    ],
  },
  {
    id: 'terminos',
    titulo: { es: 'Términos de uso', en: 'Terms of use' },
    parrafos: [
      {
        es: 'Este sitio es una demostración. Los productos, las marcas, los precios y la tienda son ficticios: ningún pedido se cobra ni se entrega.',
        en: 'This site is a demo. The products, brands, prices and store are fictional: no order is charged or delivered.',
      },
      {
        es: 'Los precios y el envío siempre se confirman en el servidor al enviar el pedido. Si algo cambia (por ejemplo, un producto se agota), te avisamos antes de confirmar.',
        en: 'Prices and delivery are always confirmed on the server when you place the order. If something changes (for example, a product sells out), we let you know before confirming.',
      },
      {
        es: 'La venta de bebidas con alcohol es solo para mayores de 18 años.',
        en: 'Alcoholic beverages are sold to adults 18 and older only.',
      },
    ],
  },
  {
    id: 'privacidad',
    titulo: { es: 'Privacidad', en: 'Privacy' },
    parrafos: [
      {
        es: 'En la demo entrás con una sesión anónima: no te pedimos correo ni contraseña.',
        en: 'In the demo you sign in with an anonymous session: we do not ask for your email or password.',
      },
      {
        es: 'El nombre, el teléfono y la ubicación que escribís en un pedido se guardan solo en tu burbuja de la demo y se borran solos tras 2 horas sin actividad, o al tocar "Reiniciar demo".',
        en: 'The name, phone number and location you enter in an order are stored only in your demo bubble and are deleted automatically after 2 hours of inactivity, or when you tap "Reset demo".',
      },
      {
        es: 'El carrito, el idioma y el modo claro u oscuro se guardan en tu navegador. El mapa usa OpenStreetMap: al buscar una dirección, el texto se envía a su servicio de búsqueda.',
        en: 'Your cart, language and light or dark mode are stored in your browser. The map uses OpenStreetMap: when you search for an address, the text is sent to its search service.',
      },
    ],
  },
];
