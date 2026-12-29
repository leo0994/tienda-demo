# ADR-0008: Escenas animadas de los temas

- **Estado:** reemplazada por la [0009](0009-banners-de-video.md)
- **Fecha:** 2026-12-28

## Contexto

Los temas de temporada son lo que más se ve de la tienda en cada fecha, y Leo pidió un salto de calidad en su animación: nieve, murciélagos, fuegos artificiales, flores que florecen. La tienda se usa sobre todo desde el celular, muchas veces con datos móviles y batería limitada, así que la animación no puede volver lenta la página ni gastar batería cuando nadie la ve.

## Opciones consideradas

1. **Solo CSS y SVG**: liviano y sin JavaScript, pero cientos de partículas como elementos del DOM pesan mucho y no pueden reaccionar al mouse.
2. **Una librería de animación** (GSAP, Lottie, tsParticles): mucho poder, pero suma decenas de KB, otra dependencia y, en el caso de Lottie, un flujo de diseño en After Effects.
3. **Escenas por capas**: SVG animado con CSS para las ilustraciones y un `<canvas>` propio solo para partículas, con un motor pequeño que pausa todo fuera de pantalla.

## Decisión

La opción 3. Cada tema tiene un componente `src/components/temporada/escenas/Escena<Tema>.astro` con sus capas y estilos. El motor (`src/lib/escenas/motor.ts`) se encarga de:

- ajustar el canvas a la densidad de la pantalla (máximo 2x);
- correr el ciclo solo si el banner se ve, la pestaña está activa y el tema está elegido;
- pausar las animaciones CSS fuera de pantalla (`data-pausada`);
- dibujar un cuadro quieto con "reducir movimiento";
- dar paralaje con el mouse (`--px`, `--py`).

Las partículas usan sprites: cada forma se dibuja una vez y luego solo se copia.

## Consecuencias

- Sin dependencias nuevas; cada efecto es un archivo chico y legible para aprender.
- Fuera de pantalla el costo es casi cero.
- Las escenas se dibujan a mano en SVG: cambiar una ilustración es editar código, no exportar desde un programa de diseño.
- Los seis temas viven en el HTML del inicio (el CSS muestra uno); el HTML crece unos KB, a cambio de que el selector de la demo cambie al instante.

## Actualización: rendimiento y zona del texto

- **El texto va encima de un paisaje continuo.** Antes un velo tapaba la escena detrás del texto y el banner se veía partido en dos. Ahora lo quieto (montañas, suelo) va de lado a lado, lo que se mueve rodea al texto por arriba y por abajo, y las partículas del canvas se borran donde hay letras con una mancha que se dibuja una sola vez. Una máscara de CSS sobre la escena quedó descartada: se recalcula en cada cuadro.
- **Lo quieto y lo que se mueve van en capas distintas.** Animar algo dentro de un SVG obliga a repintar el SVG entero; por eso el árbol, la casa y las rosas tienen su propio SVG y las luces van en otro encima.
- **Bucle de 12 s.** Toda duración es 12 s o una fracción exacta, así el último cuadro es igual al primero.
