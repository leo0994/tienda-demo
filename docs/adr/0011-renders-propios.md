# 0011. Productos y personajes en 3D, producidos por nosotros

- **Estado:** aceptada
- **Fecha:** 2026-12-29

## Contexto

El banner tenía calidad de video 3D, pero el resto de la página usaba dibujos planos: la misma silueta con una letra para cada producto y figuritas de un color flotando. El salto se notaba apenas se bajaba la página. Las marcas son inventadas, así que no existen fotos reales de estos productos.

## Decisión

1. **Cada producto de ejemplo tiene su render** (`scripts/productos`):
   - `catalogo.mjs` dice qué envase, colores y etiqueta lleva.
   - `etiquetas.mjs` dibuja la etiqueta con HTML y Chrome, por la tipografía.
   - `envases.py` modela el envase, le pega la etiqueta y lo fotografía con luz de estudio y fondo transparente.
   - `publicar.py` lo pasa a WebP de 640 y 320 px.
2. **El telón lo pone la página**, no la imagen: así el mismo render sirve en claro, en oscuro y con cualquier tema (`src/styles/fotos.css`).
3. **Los personajes de los temas también son renders** (`scripts/objetos`), en tiras de cuadros. El lienzo recorre la tira para aletear, girar u ondear. Las luces (chispas, brasas, fuegos artificiales) siguen dibujadas con código.

4. **El mapa del pie** (`scripts/mapa`) usa el contorno real de Costa Rica de [Natural Earth](https://www.naturalearthdata.com/), que es de dominio público. El mismo script exporta por dónde pasan los caminos en la imagen (`src/datos/mapa.json`), así la moto calza con el render. Es una maqueta decorativa, no la zona de cobertura.

## Alternativas

- **Fotos de banco:** traen marcas reales y licencias que revisar.
- **Imágenes generadas con IA:** habría que revisar las condiciones de cada servicio, y repetir la misma luz y encuadre en 100 productos es difícil.
- **Modelos 3D en vivo en el navegador:** permiten girarlos, pero pesan mucho en un celular para una lista de productos.

## Consecuencias

- Una tienda real sube sus propias fotos: `ImagenProducto` las muestra tal cual. El render es solo para los datos de ejemplo.
- Un producto creado desde el panel sin foto usa el envase dibujado con SVG.
- Agregar un producto de ejemplo pide una línea en `catalogo.mjs` y correr los tres scripts. Una prueba avisa si falta la imagen.
- El navegador guarda estas imágenes 7 días. Al volver a renderizar los personajes, subir `VERSION` en `src/lib/ambiente/formas.ts`.
