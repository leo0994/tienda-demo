# ADR-0008: Escenas animadas de los temas

- **Estado:** Aceptada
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
