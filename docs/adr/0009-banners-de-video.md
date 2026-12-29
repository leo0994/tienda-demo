# 0009. Banners de video renderizados por nosotros y registro de temas

- **Estado:** aceptada (reemplaza a la [0008](0008-escenas-animadas.md))
- **Fecha:** 2026-12-29

## Contexto

Las escenas SVG se veían como caricaturas y cada tema tenía reglas propias repartidas en varios componentes. Agregar un tema era tocar siete archivos. Se buscaba un resultado realista y comercial, con más temas y sin perder velocidad.

## Decisión

1. **Video en bucle como fondo del banner**, con los textos, botones y contadores como HTML encima.
2. **Los videos los producimos nosotros** con Blender (`scripts/videos`): modelos, materiales, luz y partículas salen del código. No hay material de terceros, así que no hay licencias que revisar.
3. **Un registro de temas** (`src/temas`): un archivo por tema con fechas, paleta, letra, formas, ícono, textos y colección. Los componentes no preguntan qué tema está activo; usan variables CSS.
4. **El calendario usa la fecha de Costa Rica** y resuelve fechas que cambian cada año (Pascua, tercer domingo de junio, Black Friday).

## Cómo se hace un video sin horas de render

Renderizar los 240 cuadros de cada video tomaría horas. En cambio, se renderiza **una imagen por grupo de luces** (base, velas, bombillos…). Como la luz se suma, el compositor las combina con distinta fuerza en cada cuadro y las velas parpadean. El fondo, la nieve, el humo o la bandera se dibujan aparte.

Lo que se mueve de verdad se renderiza aparte, por dos caminos:

- **Capas** (`with capa('globo0')`): un objeto suelto con transparencia. El compositor lo mece, lo levanta o lo inclina: globos, copas que brindan, lámparas, bolas del árbol.
- **Secuencias** (`secuencia('bola', …)`): un objeto que gira y muestra otras caras. Se renderiza un cuadro por posición, solo en la zona que ocupa: la bola, la rueda de carreta, el %, el avión de papel y la mariposa.

Además se guarda la **profundidad** de cada píxel. Con ella la cámara se desliza y lo cercano se corre más que lo lejano. La zona del texto (izquierda) queda quieta por diseño: ver `VIVO` y `RIEL` en `compositor.py`.

Todo es función del tiempo con vueltas enteras: el último cuadro empalma con el primero.

## Alternativas

- **Video de banco (Pexels, Coverr…):** más realista, pero depende de licencias de terceros y no calza con la marca. El sistema lo permite: basta con reemplazar los archivos de `public/temas`.
- **Video generado con IA:** igual que el anterior; hay que revisar las condiciones de cada servicio.
- **Mantener las escenas SVG:** más livianas de descargar, pero más pesadas de animar y con aspecto infantil.

## Consecuencias

- Solo se descarga el video del tema activo; en el celular, una versión de 720 px.
- Con "reducir movimiento" o "ahorro de datos" se ve la imagen de respaldo y el video es opcional.
- Los archivos suman varios MB al repositorio. Si crecen mucho, moverlos a un almacenamiento aparte.
- Cambiar una escena pide correr Blender en una computadora; no pasa por el CI.
