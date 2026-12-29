# Registro de decisiones de arquitectura (ADR)

Un ADR explica **por qué** se tomó una decisión técnica, para no tener que recordarlo ni volver a discutirlo. Se escriben cortos y no se borran: si una decisión cambia, se escribe un ADR nuevo que reemplaza al anterior.

| #                                            | Decisión                                                      | Estado                  |
| -------------------------------------------- | ------------------------------------------------------------- | ----------------------- |
| [0001](0001-astro-y-firebase.md)             | Astro + Firebase como base                                    | Aceptada                |
| [0002](0002-cloudinary-solo-fotos.md)        | Cloudinary solo para fotos, en el plan gratuito               | Aceptada                |
| [0003](0003-una-instalacion-por-comercio.md) | Una instalación por comercio, con la marca como configuración | Aceptada                |
| [0004](0004-modo-demo.md)                    | Modo demo con selector de app y datos aislados por visitante  | Aceptada                |
| [0005](0005-mapas-intercambiables.md)        | Proveedor de mapas intercambiable; OpenStreetMap en la demo   | Aceptada                |
| [0006](0006-espanol-e-ingles.md)             | Español e inglés desde el inicio, en interfaz y contenido     | Aceptada                |
| [0007](0007-modelo-de-datos.md)              | Presentaciones dentro del producto e inventario aparte        | Aceptada                |
| [0008](0008-escenas-animadas.md)             | Escenas por capas: SVG con CSS y canvas solo para partículas  | Reemplazada por la 0009 |
| [0009](0009-banners-de-video.md)             | Banners de video propios y registro de temas                  | Aceptada                |
| [0010](0010-demo-sin-servidor.md)            | La demo sigue en el navegador si el servidor no responde      | Aceptada                |
| [0011](0011-renders-propios.md)              | Productos y personajes en 3D, producidos por nosotros         | Aceptada                |

Para uno nuevo, copiá [la plantilla](0000-plantilla.md) con el siguiente número.
