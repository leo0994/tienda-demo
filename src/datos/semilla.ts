/**
 * Datos de ejemplo de la demo: Pulpería El Tico.
 *
 * Todas las marcas son inventadas (CLAUDE.md: nada de marcas reales).
 * Los códigos de barras usan el prefijo 200, que GS1 reserva para uso
 * interno de cada tienda: nunca chocan con el código de un producto real.
 *
 * Para que sea fácil de leer y editar, cada producto se escribe en una
 * línea y `armarProducto` lo convierte al modelo completo.
 */
import type { ConfigTienda, Inventario, Producto, Seccion } from '@/lib/modelo';
import { digitoVerificadorEan13, idInventario } from '@/lib/modelo';

export const SUCURSAL = 'principal';

export const configTienda: ConfigTienda = {
  nombre: 'Pulpería El Tico',
  tipo: { es: 'Mini súper y licorera', en: 'Convenience store and liquor shop' },
  colorMarca: '#c2a35a',
  whatsapp: '+50600000000', // ficticio
  sinpe: { numero: '0000-0000', titular: 'Pulpería El Tico (demo)' },
  direccion: { es: 'Barrio ficticio, San José', en: 'Fictional neighborhood, San José' },
  horario: { es: 'Abierto 24/7', en: 'Open 24/7' },
  modoDemo: true,
  vendeAlcohol: true,
  asignacionAutomatica: true,
  // PENDIENTE: tarifas de ejemplo; cada comercio define las suyas en el panel.
  entregas: {
    tarifaBase: 1000,
    precioPorKm: 300,
    radioMaximoKm: 5,
    sinCedula: 'preguntar',
    compraMinima: 3000,
    envioGratisDesde: 25000,
    pausadas: false,
  },
  sucursalPrincipal: SUCURSAL,
  // Ficticia: centro de San José
  ubicacion: { lat: 9.9325, lng: -84.0795 },
};

export const secciones: Seccion[] = [
  { id: 'licores', nombre: { es: 'Licores', en: 'Spirits' } },
  { id: 'cervezas', nombre: { es: 'Cervezas', en: 'Beer' } },
  { id: 'vinos', nombre: { es: 'Vinos', en: 'Wine' } },
  { id: 'snacks', nombre: { es: 'Snacks', en: 'Snacks' } },
  { id: 'refrescos', nombre: { es: 'Refrescos', en: 'Soft drinks' } },
  { id: 'panaderia', nombre: { es: 'Panadería', en: 'Bakery' } },
  { id: 'abarrotes', nombre: { es: 'Abarrotes', en: 'Groceries' } },
].map((s, i) => ({
  ...s,
  orden: i + 1,
  visible: true,
  enInicio: true,
  requiereEdad: ['licores', 'cervezas', 'vinos'].includes(s.id),
}));

/** [nombre es, nombre en, precio, oferta?] */
type FilaPresentacion = [string, string, number, number?];

interface FilaProducto {
  id: string;
  es: string;
  en: string;
  marca: string;
  secciones: string[];
  desc: [string, string];
  pres: FilaPresentacion[];
  destacado?: boolean;
}

const ALCOHOL = new Set(['licores', 'cervezas', 'vinos']);

// prettier-ignore
const filas: FilaProducto[] = [
  // ── Licores ───────────────────────────────────────────────
  { id: 'ron-tucan-anejo', es: 'Ron Tucán Añejo 7 años', en: 'Tucán Aged Rum 7 Years', marca: 'Tucán', secciones: ['licores'], desc: ['Ron añejado en barricas de roble, notas de vainilla y caramelo.', 'Oak-aged rum with vanilla and caramel notes.'], pres: [['Botella 750 ml', '750 ml bottle', 14500, 12900], ['Botella 1 L', '1 L bottle', 18900]], destacado: true },
  { id: 'ron-tucan-blanco', es: 'Ron Tucán Blanco', en: 'Tucán White Rum', marca: 'Tucán', secciones: ['licores'], desc: ['Ron blanco suave, ideal para cócteles.', 'Smooth white rum, great for cocktails.'], pres: [['Botella 750 ml', '750 ml bottle', 8900], ['Botella 1.75 L', '1.75 L bottle', 17500]] },
  { id: 'guaro-machete', es: 'Guaro Machete', en: 'Machete Guaro', marca: 'Machete', secciones: ['licores'], desc: ['Aguardiente de caña, el clásico de las fiestas.', 'Sugarcane spirit, the party classic.'], pres: [['Pacha 375 ml', '375 ml flask', 3900], ['Botella 750 ml', '750 ml bottle', 6900], ['Botella 1 L', '1 L bottle', 8500]], destacado: true },
  { id: 'guaro-machete-limon', es: 'Guaro Machete Limón', en: 'Machete Lime Guaro', marca: 'Machete', secciones: ['licores'], desc: ['Aguardiente con sabor a limón mandarina.', 'Guaro with mandarin lime flavor.'], pres: [['Botella 750 ml', '750 ml bottle', 7200]] },
  { id: 'vodka-nieve-alta', es: 'Vodka Nieve Alta', en: 'Nieve Alta Vodka', marca: 'Nieve Alta', secciones: ['licores'], desc: ['Vodka destilado cinco veces.', 'Five-times distilled vodka.'], pres: [['Botella 750 ml', '750 ml bottle', 11500], ['Botella 1 L', '1 L bottle', 14900, 13500]] },
  { id: 'ginebra-bruma', es: 'Ginebra Bruma', en: 'Bruma Gin', marca: 'Bruma', secciones: ['licores'], desc: ['Ginebra seca con enebro y cáscara de naranja.', 'Dry gin with juniper and orange peel.'], pres: [['Botella 750 ml', '750 ml bottle', 16900]] },
  { id: 'whisky-roble-negro', es: 'Whisky Roble Negro 12 años', en: 'Roble Negro 12 Year Whisky', marca: 'Roble Negro', secciones: ['licores'], desc: ['Whisky de malta con final ahumado.', 'Malt whisky with a smoky finish.'], pres: [['Botella 750 ml', '750 ml bottle', 32500]], destacado: true },
  { id: 'whisky-roble-negro-joven', es: 'Whisky Roble Negro', en: 'Roble Negro Whisky', marca: 'Roble Negro', secciones: ['licores'], desc: ['Whisky mezclado, suave y versátil.', 'Smooth, versatile blended whisky.'], pres: [['Botella 750 ml', '750 ml bottle', 18500], ['Botella 1 L', '1 L bottle', 23900]] },
  { id: 'tequila-sol-de-agave', es: 'Tequila Sol de Agave Reposado', en: 'Sol de Agave Reposado Tequila', marca: 'Sol de Agave', secciones: ['licores'], desc: ['Tequila reposado 100 % agave.', '100% agave reposado tequila.'], pres: [['Botella 750 ml', '750 ml bottle', 24900, 21900]] },
  { id: 'tequila-sol-de-agave-blanco', es: 'Tequila Sol de Agave Blanco', en: 'Sol de Agave Blanco Tequila', marca: 'Sol de Agave', secciones: ['licores'], desc: ['Tequila blanco de sabor limpio.', 'Clean-tasting blanco tequila.'], pres: [['Botella 750 ml', '750 ml bottle', 19900]] },
  { id: 'crema-cafe-montana', es: 'Crema de Café Montaña', en: 'Montaña Coffee Cream Liqueur', marca: 'Montaña', secciones: ['licores'], desc: ['Licor cremoso con café de altura.', 'Creamy liqueur with highland coffee.'], pres: [['Botella 750 ml', '750 ml bottle', 12500]] },
  { id: 'ron-tucan-coco', es: 'Ron Tucán Coco', en: 'Tucán Coconut Rum', marca: 'Tucán', secciones: ['licores'], desc: ['Ron con sabor a coco tostado.', 'Toasted coconut flavored rum.'], pres: [['Botella 750 ml', '750 ml bottle', 9900]] },
  { id: 'vodka-nieve-alta-frutos', es: 'Vodka Nieve Alta Frutos Rojos', en: 'Nieve Alta Berry Vodka', marca: 'Nieve Alta', secciones: ['licores'], desc: ['Vodka saborizado con frutos rojos.', 'Berry-flavored vodka.'], pres: [['Botella 750 ml', '750 ml bottle', 12500]] },
  { id: 'cocktail-listo-mojito', es: 'Cóctel Listo Mojito', en: 'Ready-to-Drink Mojito', marca: 'Brisa', secciones: ['licores'], desc: ['Mojito listo para servir con hielo.', 'Ready-to-serve mojito, just add ice.'], pres: [['Lata 350 ml', '350 ml can', 1400], ['Six pack', 'Six pack', 7900]] },
  { id: 'cocktail-listo-pina', es: 'Cóctel Listo Piña Colada', en: 'Ready-to-Drink Piña Colada', marca: 'Brisa', secciones: ['licores'], desc: ['Piña colada cremosa lista para servir.', 'Creamy ready-to-serve piña colada.'], pres: [['Lata 350 ml', '350 ml can', 1400]] },
  { id: 'anis-estrella', es: 'Anís Estrella Dulce', en: 'Estrella Sweet Anisette', marca: 'Estrella', secciones: ['licores'], desc: ['Licor de anís dulce, para después de comer.', 'Sweet anise liqueur, an after-dinner drink.'], pres: [['Botella 750 ml', '750 ml bottle', 10500]] },

  // ── Cervezas ──────────────────────────────────────────────
  { id: 'cerveza-quetzal-lager', es: 'Cerveza Quetzal Lager', en: 'Quetzal Lager Beer', marca: 'Quetzal', secciones: ['cervezas'], desc: ['Lager dorada y refrescante.', 'Crisp golden lager.'], pres: [['Lata 350 ml', '350 ml can', 950], ['Six pack latas', 'Six pack cans', 5200, 4800], ['Caja 24 latas', 'Case of 24 cans', 19900]], destacado: true },
  { id: 'cerveza-quetzal-light', es: 'Cerveza Quetzal Light', en: 'Quetzal Light Beer', marca: 'Quetzal', secciones: ['cervezas'], desc: ['Lager ligera, menos calorías.', 'Light lager, fewer calories.'], pres: [['Lata 350 ml', '350 ml can', 950], ['Six pack latas', 'Six pack cans', 5200]] },
  { id: 'cerveza-ceibo-rubia', es: 'Cerveza Ceibo Rubia', en: 'Ceibo Blonde Ale', marca: 'Ceibo', secciones: ['cervezas'], desc: ['Ale rubia con notas de miel.', 'Blonde ale with honey notes.'], pres: [['Botella 355 ml', '355 ml bottle', 1500], ['Four pack', 'Four pack', 5500]] },
  { id: 'cerveza-mapache-negra', es: 'Cerveza Mapache Negra', en: 'Mapache Stout', marca: 'Mapache', secciones: ['cervezas'], desc: ['Stout oscura con café y cacao.', 'Dark stout with coffee and cocoa.'], pres: [['Botella 355 ml', '355 ml bottle', 1900]] },
  { id: 'cerveza-colibri-ipa', es: 'Cerveza Colibrí IPA', en: 'Colibrí IPA', marca: 'Colibrí', secciones: ['cervezas'], desc: ['IPA artesanal con lúpulo cítrico.', 'Craft IPA with citrus hops.'], pres: [['Botella 355 ml', '355 ml bottle', 2200], ['Four pack', 'Four pack', 7900, 6900]], destacado: true },
  { id: 'cerveza-colibri-wheat', es: 'Cerveza Colibrí Trigo', en: 'Colibrí Wheat Beer', marca: 'Colibrí', secciones: ['cervezas'], desc: ['Cerveza de trigo turbia y frutal.', 'Hazy, fruity wheat beer.'], pres: [['Botella 355 ml', '355 ml bottle', 2100]] },
  { id: 'cerveza-quetzal-michelada', es: 'Quetzal Michelada', en: 'Quetzal Michelada', marca: 'Quetzal', secciones: ['cervezas'], desc: ['Lager preparada con limón y sal.', 'Lager mixed with lime and salt.'], pres: [['Lata 350 ml', '350 ml can', 1100]] },
  { id: 'cerveza-ceibo-roja', es: 'Cerveza Ceibo Roja', en: 'Ceibo Red Ale', marca: 'Ceibo', secciones: ['cervezas'], desc: ['Ale roja maltosa.', 'Malty red ale.'], pres: [['Botella 355 ml', '355 ml bottle', 1600]] },
  { id: 'cerveza-trueno-pilsen', es: 'Cerveza Trueno Pilsen', en: 'Trueno Pilsner', marca: 'Trueno', secciones: ['cervezas'], desc: ['Pilsen ligera y amarga.', 'Light, bitter pilsner.'], pres: [['Lata 350 ml', '350 ml can', 900], ['Lata 473 ml', '473 ml can', 1200], ['Six pack latas', 'Six pack cans', 4900]] },
  { id: 'cerveza-trueno-sin-alcohol', es: 'Cerveza Trueno 0.0', en: 'Trueno 0.0 Beer', marca: 'Trueno', secciones: ['cervezas'], desc: ['Todo el sabor, sin alcohol.', 'All the flavor, no alcohol.'], pres: [['Lata 350 ml', '350 ml can', 950]] },
  { id: 'hard-seltzer-brisa', es: 'Hard Seltzer Brisa Maracuyá', en: 'Brisa Passion Fruit Hard Seltzer', marca: 'Brisa', secciones: ['cervezas'], desc: ['Agua con gas, alcohol y maracuyá.', 'Sparkling water with alcohol and passion fruit.'], pres: [['Lata 355 ml', '355 ml can', 1300], ['Six pack', 'Six pack', 7200]] },
  { id: 'cerveza-mapache-ambar', es: 'Cerveza Mapache Ámbar', en: 'Mapache Amber Ale', marca: 'Mapache', secciones: ['cervezas'], desc: ['Ale ámbar con caramelo tostado.', 'Amber ale with toasted caramel.'], pres: [['Botella 355 ml', '355 ml bottle', 1800]] },
  { id: 'chilera-michelada', es: 'Mezcla para Michelada', en: 'Michelada Mix', marca: 'Chilera', secciones: ['cervezas', 'abarrotes'], desc: ['Mezcla picante para preparar micheladas.', 'Spicy mix to make micheladas.'], pres: [['Botella 500 ml', '500 ml bottle', 1900]] },
  { id: 'cerveza-quetzal-botella', es: 'Cerveza Quetzal Lager Retornable', en: 'Quetzal Lager Returnable', marca: 'Quetzal', secciones: ['cervezas'], desc: ['La misma lager en botella retornable.', 'The same lager in a returnable bottle.'], pres: [['Botella 350 ml', '350 ml bottle', 800], ['Caja 12 botellas', 'Case of 12 bottles', 8900]] },

  // ── Vinos ─────────────────────────────────────────────────
  { id: 'vino-garza-blanca-tinto', es: 'Vino Garza Blanca Cabernet', en: 'Garza Blanca Cabernet', marca: 'Garza Blanca', secciones: ['vinos'], desc: ['Tinto con cuerpo, frutos negros.', 'Full-bodied red with dark fruit.'], pres: [['Botella 750 ml', '750 ml bottle', 7900, 6900]], destacado: true },
  { id: 'vino-garza-blanca-blanco', es: 'Vino Garza Blanca Sauvignon Blanc', en: 'Garza Blanca Sauvignon Blanc', marca: 'Garza Blanca', secciones: ['vinos'], desc: ['Blanco fresco y cítrico.', 'Fresh, citrusy white.'], pres: [['Botella 750 ml', '750 ml bottle', 7500]] },
  { id: 'vino-garza-blanca-rosado', es: 'Vino Garza Blanca Rosado', en: 'Garza Blanca Rosé', marca: 'Garza Blanca', secciones: ['vinos'], desc: ['Rosado ligero con fresa.', 'Light rosé with strawberry.'], pres: [['Botella 750 ml', '750 ml bottle', 7500]] },
  { id: 'vino-cerro-alto-malbec', es: 'Vino Cerro Alto Malbec', en: 'Cerro Alto Malbec', marca: 'Cerro Alto', secciones: ['vinos'], desc: ['Malbec intenso y especiado.', 'Intense, spicy malbec.'], pres: [['Botella 750 ml', '750 ml bottle', 11900]] },
  { id: 'vino-cerro-alto-merlot', es: 'Vino Cerro Alto Merlot', en: 'Cerro Alto Merlot', marca: 'Cerro Alto', secciones: ['vinos'], desc: ['Merlot suave con ciruela.', 'Smooth merlot with plum.'], pres: [['Botella 750 ml', '750 ml bottle', 10500]] },
  { id: 'vino-cerro-alto-reserva', es: 'Vino Cerro Alto Gran Reserva', en: 'Cerro Alto Gran Reserva', marca: 'Cerro Alto', secciones: ['vinos'], desc: ['Tinto de guarda, 18 meses en barrica.', 'Cellar-worthy red, 18 months in oak.'], pres: [['Botella 750 ml', '750 ml bottle', 21900]] },
  { id: 'espumante-burbuja', es: 'Espumante Burbuja Brut', en: 'Burbuja Brut Sparkling Wine', marca: 'Burbuja', secciones: ['vinos'], desc: ['Espumante seco para celebrar.', 'Dry sparkling wine to celebrate.'], pres: [['Botella 750 ml', '750 ml bottle', 12900, 10900]] },
  { id: 'espumante-burbuja-moscato', es: 'Espumante Burbuja Moscato', en: 'Burbuja Moscato', marca: 'Burbuja', secciones: ['vinos'], desc: ['Espumante dulce y aromático.', 'Sweet, aromatic sparkling wine.'], pres: [['Botella 750 ml', '750 ml bottle', 9900]] },
  { id: 'vino-caja-garza', es: 'Vino Garza Blanca Tinto en Caja', en: 'Garza Blanca Boxed Red', marca: 'Garza Blanca', secciones: ['vinos'], desc: ['Tinto de mesa en práctica caja.', 'Table red in a handy box.'], pres: [['Caja 1 L', '1 L box', 4500], ['Caja 3 L', '3 L box', 11500]] },
  { id: 'sangria-brisa', es: 'Sangría Brisa', en: 'Brisa Sangria', marca: 'Brisa', secciones: ['vinos'], desc: ['Sangría lista con frutas.', 'Ready-made sangria with fruit.'], pres: [['Botella 1 L', '1 L bottle', 5500]] },

  // ── Snacks ────────────────────────────────────────────────
  { id: 'papas-yiguirro-sal', es: 'Papas Yigüirro con Sal', en: 'Yigüirro Salted Chips', marca: 'Yigüirro', secciones: ['snacks'], desc: ['Papas tostadas con sal de mar.', 'Crispy chips with sea salt.'], pres: [['Bolsa 45 g', '45 g bag', 650], ['Bolsa 150 g', '150 g bag', 1650]], destacado: true },
  { id: 'papas-yiguirro-limon', es: 'Papas Yigüirro Limón', en: 'Yigüirro Lime Chips', marca: 'Yigüirro', secciones: ['snacks'], desc: ['Papas con limón y pimienta.', 'Chips with lime and pepper.'], pres: [['Bolsa 45 g', '45 g bag', 650], ['Bolsa 150 g', '150 g bag', 1650]] },
  { id: 'platanitos-pizote', es: 'Platanitos Pizote', en: 'Pizote Plantain Chips', marca: 'Pizote', secciones: ['snacks'], desc: ['Plátano verde frito en tajadas.', 'Fried green plantain slices.'], pres: [['Bolsa 70 g', '70 g bag', 800]] },
  { id: 'chicharrones-pizote', es: 'Chicharrones Pizote', en: 'Pizote Pork Rinds', marca: 'Pizote', secciones: ['snacks'], desc: ['Chicharrón crujiente con chile.', 'Crunchy pork rinds with chili.'], pres: [['Bolsa 60 g', '60 g bag', 950]] },
  { id: 'mani-salado-cosecha', es: 'Maní Salado La Cosecha', en: 'La Cosecha Salted Peanuts', marca: 'La Cosecha', secciones: ['snacks'], desc: ['Maní tostado con sal.', 'Roasted salted peanuts.'], pres: [['Bolsa 100 g', '100 g bag', 900], ['Bolsa 400 g', '400 g bag', 2900]] },
  { id: 'mani-japones-cosecha', es: 'Maní Japonés La Cosecha', en: 'La Cosecha Japanese Peanuts', marca: 'La Cosecha', secciones: ['snacks'], desc: ['Maní con cubierta crujiente de soya.', 'Peanuts with a crunchy soy coating.'], pres: [['Bolsa 100 g', '100 g bag', 950]] },
  { id: 'nachos-zapote', es: 'Nachos Zapote Queso', en: 'Zapote Cheese Nachos', marca: 'Zapote', secciones: ['snacks'], desc: ['Tortillitas de maíz sabor queso.', 'Cheese-flavored corn chips.'], pres: [['Bolsa 70 g', '70 g bag', 850], ['Bolsa 200 g', '200 g bag', 1950, 1700]] },
  { id: 'palomitas-zapote', es: 'Palomitas Zapote Mantequilla', en: 'Zapote Butter Popcorn', marca: 'Zapote', secciones: ['snacks'], desc: ['Palomitas para microondas.', 'Microwave popcorn.'], pres: [['Caja 3 bolsas', 'Box of 3 bags', 1600]] },
  { id: 'galletas-cas-chocolate', es: 'Galletas Cas con Chispas', en: 'Cas Chocolate Chip Cookies', marca: 'Cas', secciones: ['snacks'], desc: ['Galletas con chispas de chocolate.', 'Chocolate chip cookies.'], pres: [['Paquete 120 g', '120 g pack', 1100]], destacado: true },
  { id: 'galletas-cas-soda', es: 'Galletas Cas Soda', en: 'Cas Soda Crackers', marca: 'Cas', secciones: ['snacks', 'abarrotes'], desc: ['Galleta soda clásica.', 'Classic soda crackers.'], pres: [['Paquete 6 tacos', '6-sleeve pack', 1350]] },
  { id: 'chocolate-cacao-tico', es: 'Chocolate Cacao Tico Leche', en: 'Cacao Tico Milk Chocolate', marca: 'Cacao Tico', secciones: ['snacks'], desc: ['Barra de chocolate con leche.', 'Milk chocolate bar.'], pres: [['Barra 40 g', '40 g bar', 700], ['Barra 100 g', '100 g bar', 1500]] },
  { id: 'chocolate-cacao-tico-oscuro', es: 'Chocolate Cacao Tico 70 %', en: 'Cacao Tico 70% Dark Chocolate', marca: 'Cacao Tico', secciones: ['snacks'], desc: ['Chocolate oscuro intenso.', 'Intense dark chocolate.'], pres: [['Barra 100 g', '100 g bar', 1900]] },
  { id: 'gomitas-arcoiris', es: 'Gomitas Arcoíris', en: 'Arcoíris Gummies', marca: 'Arcoíris', secciones: ['snacks'], desc: ['Gomitas de frutas surtidas.', 'Assorted fruit gummies.'], pres: [['Bolsa 90 g', '90 g bag', 750]] },
  { id: 'mezcla-botanas', es: 'Mezcla Botanera La Cosecha', en: 'La Cosecha Party Mix', marca: 'La Cosecha', secciones: ['snacks'], desc: ['Maní, pretzels y galletitas.', 'Peanuts, pretzels and crackers.'], pres: [['Bolsa 250 g', '250 g bag', 2300]] },
  { id: 'chiles-encurtidos', es: 'Chilero Casero', en: 'Homemade-Style Pickled Chilies', marca: 'Chilera', secciones: ['snacks', 'abarrotes'], desc: ['Encurtido picante de verduras.', 'Spicy pickled vegetables.'], pres: [['Frasco 350 g', '350 g jar', 1800]] },
  { id: 'tortillitas-zapote-picantes', es: 'Tortillitas Zapote Picantes', en: 'Zapote Spicy Tortilla Chips', marca: 'Zapote', secciones: ['snacks'], desc: ['Tortillitas con chile y limón.', 'Tortilla chips with chili and lime.'], pres: [['Bolsa 70 g', '70 g bag', 850]] },

  // ── Refrescos ─────────────────────────────────────────────
  { id: 'cola-chispa', es: 'Refresco Chispa Cola', en: 'Chispa Cola', marca: 'Chispa', secciones: ['refrescos'], desc: ['Gaseosa de cola bien fría.', 'Ice-cold cola.'], pres: [['Lata 355 ml', '355 ml can', 700], ['Botella 600 ml', '600 ml bottle', 950], ['Botella 2.5 L', '2.5 L bottle', 1950, 1750]], destacado: true },
  { id: 'cola-chispa-cero', es: 'Refresco Chispa Cola Cero', en: 'Chispa Cola Zero', marca: 'Chispa', secciones: ['refrescos'], desc: ['Cola sin azúcar.', 'Sugar-free cola.'], pres: [['Lata 355 ml', '355 ml can', 700], ['Botella 2.5 L', '2.5 L bottle', 1950]] },
  { id: 'naranja-chispa', es: 'Refresco Chispa Naranja', en: 'Chispa Orange Soda', marca: 'Chispa', secciones: ['refrescos'], desc: ['Gaseosa de naranja.', 'Orange soda.'], pres: [['Botella 600 ml', '600 ml bottle', 900], ['Botella 2.5 L', '2.5 L bottle', 1850]] },
  { id: 'kola-roja-chispa', es: 'Refresco Chispa Kola Roja', en: 'Chispa Red Kola', marca: 'Chispa', secciones: ['refrescos'], desc: ['El sabor de kola roja de siempre.', 'The classic red kola flavor.'], pres: [['Botella 600 ml', '600 ml bottle', 900], ['Botella 2.5 L', '2.5 L bottle', 1850]] },
  { id: 'agua-fuente-clara', es: 'Agua Fuente Clara', en: 'Fuente Clara Water', marca: 'Fuente Clara', secciones: ['refrescos'], desc: ['Agua purificada.', 'Purified water.'], pres: [['Botella 600 ml', '600 ml bottle', 600], ['Botella 1.5 L', '1.5 L bottle', 950], ['Galón 3.8 L', '3.8 L jug', 1700]] },
  { id: 'agua-fuente-clara-gas', es: 'Agua Fuente Clara con Gas', en: 'Fuente Clara Sparkling Water', marca: 'Fuente Clara', secciones: ['refrescos'], desc: ['Agua mineral con gas.', 'Sparkling mineral water.'], pres: [['Botella 600 ml', '600 ml bottle', 750]] },
  { id: 'jugo-finca-naranja', es: 'Jugo La Finca Naranja', en: 'La Finca Orange Juice', marca: 'La Finca', secciones: ['refrescos'], desc: ['Jugo de naranja natural.', 'Natural orange juice.'], pres: [['Caja 1 L', '1 L carton', 1600]] },
  { id: 'jugo-finca-cas', es: 'Refresco La Finca Cas', en: 'La Finca Cas Fruit Drink', marca: 'La Finca', secciones: ['refrescos'], desc: ['Bebida de cas, bien tica.', 'Cas fruit drink, a Costa Rican favorite.'], pres: [['Botella 500 ml', '500 ml bottle', 850], ['Botella 2 L', '2 L bottle', 1900]] },
  { id: 'te-frio-durazno', es: 'Té Frío Hoja Durazno', en: 'Hoja Peach Iced Tea', marca: 'Hoja', secciones: ['refrescos'], desc: ['Té negro con durazno.', 'Black tea with peach.'], pres: [['Botella 500 ml', '500 ml bottle', 900]] },
  { id: 'te-frio-limon', es: 'Té Frío Hoja Limón', en: 'Hoja Lemon Iced Tea', marca: 'Hoja', secciones: ['refrescos'], desc: ['Té negro con limón.', 'Black tea with lemon.'], pres: [['Botella 500 ml', '500 ml bottle', 900]] },
  { id: 'energizante-rayo', es: 'Bebida Energética Rayo', en: 'Rayo Energy Drink', marca: 'Rayo', secciones: ['refrescos'], desc: ['Energía para la madrugada.', 'Energy for late nights.'], pres: [['Lata 473 ml', '473 ml can', 1300, 1100]], destacado: true },
  { id: 'hidratante-ola', es: 'Bebida Hidratante Ola Uva', en: 'Ola Grape Sports Drink', marca: 'Ola', secciones: ['refrescos'], desc: ['Bebida hidratante con electrolitos.', 'Sports drink with electrolytes.'], pres: [['Botella 600 ml', '600 ml bottle', 1000]] },
  { id: 'agua-tonica-chispa', es: 'Agua Tónica Chispa', en: 'Chispa Tonic Water', marca: 'Chispa', secciones: ['refrescos'], desc: ['Para tus cócteles con ginebra.', 'For your gin cocktails.'], pres: [['Lata 355 ml', '355 ml can', 800]] },
  { id: 'ginger-ale-chispa', es: 'Ginger Ale Chispa', en: 'Chispa Ginger Ale', marca: 'Chispa', secciones: ['refrescos'], desc: ['Gaseosa de jengibre.', 'Ginger soda.'], pres: [['Lata 355 ml', '355 ml can', 800]] },
  { id: 'hielo-glaciar', es: 'Hielo Glaciar', en: 'Glaciar Ice', marca: 'Glaciar', secciones: ['refrescos', 'abarrotes'], desc: ['Hielo en cubos de agua purificada.', 'Purified-water ice cubes.'], pres: [['Bolsa 2 kg', '2 kg bag', 1000], ['Bolsa 5 kg', '5 kg bag', 2000]], destacado: true },
  { id: 'cafe-frio-montana', es: 'Café Frío Montaña', en: 'Montaña Iced Coffee', marca: 'Montaña', secciones: ['refrescos'], desc: ['Café con leche listo para tomar.', 'Ready-to-drink iced latte.'], pres: [['Botella 300 ml', '300 ml bottle', 1200]] },

  // ── Panadería ─────────────────────────────────────────────
  { id: 'pan-cuadrado-horno', es: 'Pan Cuadrado El Horno', en: 'El Horno Sandwich Bread', marca: 'El Horno', secciones: ['panaderia'], desc: ['Pan blanco en rebanadas.', 'Sliced white bread.'], pres: [['Paquete 500 g', '500 g loaf', 1500], ['Paquete 750 g', '750 g loaf', 1950]] },
  { id: 'pan-integral-horno', es: 'Pan Integral El Horno', en: 'El Horno Whole Wheat Bread', marca: 'El Horno', secciones: ['panaderia'], desc: ['Pan integral con semillas.', 'Whole wheat bread with seeds.'], pres: [['Paquete 500 g', '500 g loaf', 1750]] },
  { id: 'baguette-horno', es: 'Baguette El Horno', en: 'El Horno Baguette', marca: 'El Horno', secciones: ['panaderia'], desc: ['Baguette horneada del día.', 'Freshly baked baguette.'], pres: [['Unidad', 'Each', 900]] },
  { id: 'pan-dulce-horno', es: 'Pan Dulce El Horno', en: 'El Horno Sweet Bread', marca: 'El Horno', secciones: ['panaderia'], desc: ['Pan dulce suave.', 'Soft sweet bread.'], pres: [['Paquete 6 unidades', 'Pack of 6', 1400]] },
  { id: 'cangrejos-horno', es: 'Cangrejos El Horno', en: 'El Horno Croissants', marca: 'El Horno', secciones: ['panaderia'], desc: ['Cangrejos de mantequilla.', 'Butter croissants.'], pres: [['Paquete 4 unidades', 'Pack of 4', 1800, 1500]], destacado: true },
  { id: 'empanadas-horno', es: 'Empanadas de Queso El Horno', en: 'El Horno Cheese Turnovers', marca: 'El Horno', secciones: ['panaderia'], desc: ['Empanadas horneadas rellenas de queso.', 'Baked turnovers filled with cheese.'], pres: [['Unidad', 'Each', 800]] },
  { id: 'tortillas-maiz', es: 'Tortillas de Maíz La Molienda', en: 'La Molienda Corn Tortillas', marca: 'La Molienda', secciones: ['panaderia', 'abarrotes'], desc: ['Tortillas de maíz palmeadas.', 'Hand-pressed corn tortillas.'], pres: [['Paquete 10 unidades', 'Pack of 10', 1000]] },
  { id: 'tortillas-harina', es: 'Tortillas de Harina La Molienda', en: 'La Molienda Flour Tortillas', marca: 'La Molienda', secciones: ['panaderia', 'abarrotes'], desc: ['Tortillas de harina para burritos.', 'Flour tortillas for burritos.'], pres: [['Paquete 10 unidades', 'Pack of 10', 1450]] },
  { id: 'queque-seco-horno', es: 'Queque Seco El Horno', en: 'El Horno Pound Cake', marca: 'El Horno', secciones: ['panaderia'], desc: ['Queque seco de vainilla.', 'Vanilla pound cake.'], pres: [['Unidad 400 g', '400 g cake', 2500]] },
  { id: 'galletas-avena-horno', es: 'Galletas de Avena El Horno', en: 'El Horno Oatmeal Cookies', marca: 'El Horno', secciones: ['panaderia', 'snacks'], desc: ['Galletas de avena y pasas.', 'Oatmeal raisin cookies.'], pres: [['Bolsa 6 unidades', 'Bag of 6', 1300]] },

  // ── Abarrotes ─────────────────────────────────────────────
  { id: 'arroz-espiga', es: 'Arroz Espiga 99 %', en: 'Espiga Rice 99%', marca: 'Espiga', secciones: ['abarrotes'], desc: ['Arroz blanco grano entero.', 'Whole-grain white rice.'], pres: [['Bolsa 1 kg', '1 kg bag', 1250], ['Bolsa 2 kg', '2 kg bag', 2400, 2150]], destacado: true },
  { id: 'frijoles-negros-cosecha', es: 'Frijoles Negros La Cosecha', en: 'La Cosecha Black Beans', marca: 'La Cosecha', secciones: ['abarrotes'], desc: ['Frijol negro seleccionado.', 'Selected black beans.'], pres: [['Bolsa 900 g', '900 g bag', 1650]] },
  { id: 'frijoles-molidos', es: 'Frijoles Molidos La Cosecha', en: 'La Cosecha Refried Beans', marca: 'La Cosecha', secciones: ['abarrotes'], desc: ['Frijoles molidos listos.', 'Ready-to-eat refried beans.'], pres: [['Bolsa 400 g', '400 g pouch', 1100]] },
  { id: 'azucar-trapiche', es: 'Azúcar El Trapiche', en: 'El Trapiche Sugar', marca: 'El Trapiche', secciones: ['abarrotes'], desc: ['Azúcar blanca.', 'White sugar.'], pres: [['Bolsa 1 kg', '1 kg bag', 1050], ['Bolsa 2 kg', '2 kg bag', 2000]] },
  { id: 'cafe-montana-molido', es: 'Café Montaña Molido', en: 'Montaña Ground Coffee', marca: 'Montaña', secciones: ['abarrotes'], desc: ['Café tostado y molido de altura.', 'Roasted and ground highland coffee.'], pres: [['Bolsa 250 g', '250 g bag', 2300], ['Bolsa 500 g', '500 g bag', 4300, 3900]], destacado: true },
  { id: 'leche-pradera', es: 'Leche La Pradera Entera', en: 'La Pradera Whole Milk', marca: 'La Pradera', secciones: ['abarrotes'], desc: ['Leche entera larga vida.', 'Shelf-stable whole milk.'], pres: [['Caja 1 L', '1 L carton', 950], ['Six pack 1 L', 'Six pack 1 L', 5400]] },
  { id: 'natilla-pradera', es: 'Natilla La Pradera', en: 'La Pradera Sour Cream', marca: 'La Pradera', secciones: ['abarrotes'], desc: ['Natilla cremosa.', 'Creamy sour cream.'], pres: [['Bolsa 250 g', '250 g pouch', 900]] },
  { id: 'queso-tierno-pradera', es: 'Queso Tierno La Pradera', en: 'La Pradera Fresh Cheese', marca: 'La Pradera', secciones: ['abarrotes'], desc: ['Queso fresco suave.', 'Soft fresh cheese.'], pres: [['Paquete 400 g', '400 g pack', 2800]] },
  { id: 'huevos-gallina-feliz', es: 'Huevos Gallina Feliz', en: 'Gallina Feliz Eggs', marca: 'Gallina Feliz', secciones: ['abarrotes'], desc: ['Huevos frescos de granja.', 'Fresh farm eggs.'], pres: [['Cartón 15 unidades', 'Carton of 15', 2600], ['Cartón 30 unidades', 'Carton of 30', 4900]] },
  { id: 'aceite-girasol', es: 'Aceite Girasol Dorado', en: 'Girasol Dorado Cooking Oil', marca: 'Girasol Dorado', secciones: ['abarrotes'], desc: ['Aceite vegetal para cocinar.', 'Vegetable cooking oil.'], pres: [['Botella 900 ml', '900 ml bottle', 2100]] },
  { id: 'salsa-inglesa-casera', es: 'Salsa Inglesa Casera', en: 'Homestyle Worcestershire Sauce', marca: 'La Molienda', secciones: ['abarrotes'], desc: ['Salsa para el gallo pinto.', 'Sauce for gallo pinto.'], pres: [['Botella 280 g', '280 g bottle', 1300]] },
  { id: 'atun-mar-azul', es: 'Atún Mar Azul en Agua', en: 'Mar Azul Tuna in Water', marca: 'Mar Azul', secciones: ['abarrotes'], desc: ['Atún en trozos en agua.', 'Chunk tuna in water.'], pres: [['Lata 140 g', '140 g can', 1100], ['Pack 3 latas', 'Pack of 3 cans', 3000]] },
  { id: 'pasta-espagueti', es: 'Espagueti La Molienda', en: 'La Molienda Spaghetti', marca: 'La Molienda', secciones: ['abarrotes'], desc: ['Pasta de sémola de trigo.', 'Durum wheat pasta.'], pres: [['Paquete 250 g', '250 g pack', 650]] },
  { id: 'salsa-tomate', es: 'Salsa de Tomate Huerta', en: 'Huerta Tomato Sauce', marca: 'Huerta', secciones: ['abarrotes'], desc: ['Salsa de tomate natural.', 'Natural tomato sauce.'], pres: [['Bolsa 400 g', '400 g pouch', 900]] },
  { id: 'sal-marina', es: 'Sal Marina Brisa del Golfo', en: 'Brisa del Golfo Sea Salt', marca: 'Brisa del Golfo', secciones: ['abarrotes'], desc: ['Sal de mar yodada.', 'Iodized sea salt.'], pres: [['Bolsa 500 g', '500 g bag', 450]] },
  { id: 'papel-higienico', es: 'Papel Higiénico Nube', en: 'Nube Toilet Paper', marca: 'Nube', secciones: ['abarrotes'], desc: ['Papel doble hoja.', 'Double-ply toilet paper.'], pres: [['Paquete 4 rollos', '4-roll pack', 1900], ['Paquete 12 rollos', '12-roll pack', 5200]] },
  { id: 'jabon-platos', es: 'Lavaplatos Destello Limón', en: 'Destello Lemon Dish Soap', marca: 'Destello', secciones: ['abarrotes'], desc: ['Jabón lavaplatos en crema.', 'Dish soap paste.'], pres: [['Tarro 500 g', '500 g tub', 1400]] },
  { id: 'detergente-destello', es: 'Detergente Destello', en: 'Destello Laundry Detergent', marca: 'Destello', secciones: ['abarrotes'], desc: ['Detergente en polvo.', 'Powder laundry detergent.'], pres: [['Bolsa 1 kg', '1 kg bag', 2400]] },
  { id: 'servilletas-nube', es: 'Servilletas Nube', en: 'Nube Napkins', marca: 'Nube', secciones: ['abarrotes'], desc: ['Servilletas de papel.', 'Paper napkins.'], pres: [['Paquete 100 unidades', 'Pack of 100', 850]] },
  { id: 'vasos-desechables', es: 'Vasos Desechables Fiesta', en: 'Fiesta Disposable Cups', marca: 'Fiesta', secciones: ['abarrotes'], desc: ['Vasos para fiestas.', 'Party cups.'], pres: [['Paquete 25 unidades', 'Pack of 25', 1200]] },
  { id: 'carbon-fogata', es: 'Carbón Fogata', en: 'Fogata Charcoal', marca: 'Fogata', secciones: ['abarrotes'], desc: ['Carbón vegetal para parrilla.', 'Charcoal for grilling.'], pres: [['Bolsa 2 kg', '2 kg bag', 2500]] },
  { id: 'baterias-rayo', es: 'Baterías Rayo AA', en: 'Rayo AA Batteries', marca: 'Rayo', secciones: ['abarrotes'], desc: ['Baterías alcalinas.', 'Alkaline batteries.'], pres: [['Paquete 4 unidades', 'Pack of 4', 2900]] },
];

/** Fecha fija de creación: los "últimos agregados" son los del final de la lista. */
const FECHA_BASE = Date.UTC(2026, 11, 1);

function armarProducto(fila: FilaProducto, indice: number): Producto {
  return {
    id: fila.id,
    nombre: { es: fila.es, en: fila.en },
    descripcion: { es: fila.desc[0], en: fila.desc[1] },
    marca: fila.marca,
    seccionIds: fila.secciones,
    esAlcohol: fila.secciones.some((s) => ALCOHOL.has(s)) && !fila.id.includes('sin-alcohol'),
    destacado: fila.destacado ?? false,
    activo: true,
    // Render propio, producido por scripts/productos
    imagen: `/productos/${fila.id}.webp`,
    creadoEn: new Date(FECHA_BASE + indice * 3_600_000).toISOString(),
    presentaciones: fila.pres.map(([es, en, precio, oferta], j) => {
      // 200 + producto (5 dígitos) + presentación (4 dígitos) + verificador
      const doce = `200${String(indice + 1).padStart(5, '0')}${String(j + 1).padStart(4, '0')}`;
      return {
        codigoBarras: doce + digitoVerificadorEan13(doce),
        nombre: { es, en },
        precio,
        precioOferta: oferta ?? null,
        disponible: true,
      };
    }),
  };
}

export const productos: Producto[] = filas.map(armarProducto);

/**
 * Stock inicial. Para que la demo muestre todos los casos, algunos
 * productos quedan con poco stock y uno agotado.
 */
export const inventario: (Inventario & { id: string })[] = productos.flatMap((p, i) =>
  p.presentaciones.map((pres) => {
    const cantidad = i === 7 ? 0 : i % 11 === 0 ? 3 : 20 + ((i * 7) % 40);
    return {
      id: idInventario(SUCURSAL, pres.codigoBarras),
      sucursalId: SUCURSAL,
      productoId: p.id,
      codigoBarras: pres.codigoBarras,
      cantidad,
      minimo: 5,
    };
  }),
);

// El producto agotado se marca como no disponible en su presentación.
for (const fila of inventario) {
  if (fila.cantidad === 0) {
    const pres = productos
      .find((p) => p.id === fila.productoId)
      ?.presentaciones.find((x) => x.codigoBarras === fila.codigoBarras);
    if (pres) pres.disponible = false;
  }
}
