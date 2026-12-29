# Contexto para agentes de IA

Leé este archivo y [docs/producto/alcance.md](docs/producto/alcance.md) antes de proponer o escribir código.

## El proyecto

**Tienda Demo** (la demo se presenta como _Pulpería El Tico_, mini súper y licorera ficticio): tienda en línea autoadministrable para comercios de barrio en Costa Rica, construida como producto reutilizable. Cada comercio tiene su propia instalación; la marca es configuración, no código. Autor: Leo Barrantes, trabaja solo.

## Cómo trabajar con Leo

- Leo está aprendiendo mientras construye: explicá el porqué de cada decisión técnica, proponé los pasos y dejá que él elija cuando hay opciones reales.
- No inventes reglas de negocio. Si algo no está definido, dejalo configurable y marcado con `// PENDIENTE:`.
- Interfaz en **español (por defecto, Costa Rica con voseo: "Pedí", "Marcá tu ubicación") e inglés**. Ningún texto escrito directo en componentes: todo en archivos de traducción. El contenido del admin se guarda como `{ es, en }`. Moneda en colones (₡).
- Nada de nombres, logos ni marcas de comercios reales en el código ni en los datos de ejemplo.

## Reglas del repo

- **Commits:** Conventional Commits en español e imperativo. Ver [docs/guias/commits.md](docs/guias/commits.md). Ejemplo: `feat(carrito): guardar el carrito en el navegador`.
- **Ramas:** `tipo/numero-descripcion` desde `main` (ej. `feat/12-login-google`). Nunca commits directos a `main`.
- **Un commit = un cambio con sentido propio.** Si hacés varios cambios, proponé varios commits.
- **Decisiones técnicas nuevas** → un ADR en `docs/adr/` con la plantilla.
- Actualizá `CHANGELOG.md` (sección "Sin publicar") cuando un cambio lo amerite.

## Stack

Astro (islas en Preact) · Firebase Authentication (solo Google; roles `admin` y `repartidor` como custom claims) · Firestore · Cloud Functions · Cloudinary (solo fotos, plan gratuito, subida firmada) · mapas con proveedor intercambiable (OpenStreetMap/Leaflet en la demo, Google opcional; ver ADR-0005) · i18n de Astro, español e inglés (ver ADR-0006) · Vitest, Jest, `@firebase/rules-unit-testing`, Playwright, Firebase Emulator Suite.

## Reglas de arquitectura

1. Toda operación con reglas de negocio (crear pedido, calcular precios y envío, descontar stock, cambiar estados) va en **Cloud Functions**, nunca en el navegador. Única excepción: la demo sin servidor (`src/lib/demoLocal.ts`, ADR-0010), que reutiliza `functions/src/negocio`. Los componentes llaman siempre por `llamar()` de `src/lib/servidor.ts`.
2. La marca y los datos del comercio salen de `config/tienda` en Firestore: nombre, logo, color de marca, WhatsApp, SINPE, dirección, horarios, módulos activos (`vendeAlcohol`, etc.).
3. Guardá `sucursalId` en stock, pedidos, motos y usuarios desde el inicio.
4. Una **presentación = un código de barras**, con su propio precio, oferta y stock. Un producto tiene una o varias presentaciones y puede estar en varias secciones.
5. Secretos (Cloudinary, Maps del servidor) en Secret Manager, nunca en el frontend ni en Git. Dos proyectos Firebase: pruebas y producción.
6. Todo se prueba contra los emuladores; ningún test toca datos reales.
7. **Modo demo** (`config/tienda.modoDemo`): modal "Ver demo" con login anónimo y rol elegido, pedidos aislados con `demoSesion` (burbuja compartida entre pestañas del mismo navegador, borrada tras 2 h sin actividad o con "Reiniciar demo"), portada del producto en `/`, asignación automática de motos, selector de temas en la franja, SINPE con comprobante de ejemplo, ediciones del admin en una burbuja por visitante (`demoSesiones/{uid}`) mezclada con los datos base, configuración bloqueada, reinicio nocturno. Ver `docs/adr/0004-modo-demo.md`.

## Diseño

Con color y movimiento, pero ordenado: el producto manda. Tokens por defecto (`src/styles/tokens.css`):

| Token            | Claro                        | Oscuro    |
| ---------------- | ---------------------------- | --------- |
| Fondo            | `#FFFAF3`                    | `#1A100B` |
| Texto            | `#2A1A12`                    | `#FBF3EA` |
| Botones y acento | terracota `#B8431A`          | `#F08A4B` |
| Promos           | turquesa `#0F6B6E`           | `#146E71` |
| Marca            | `#C2A35A` (texto: `#7A5F22`) | `#D3B36A` |
| Pie              | turquesa profundo `#0D4347`  | igual     |

- **Color:** el dorado de marca no cambia con los temas. Cada tema pinta fondos, botones, franja de ofertas y pie; cada sección tiene su color (`ImagenProducto`).
- **Movimiento:** corre siempre, salvo con "reducir movimiento" del sistema. En la tienda cada parte tiene su animación con el elenco del tema (`src/lib/ambiente`, componente `Zona.astro`), envases con vida y paisaje en el pie; nada se mueve detrás de un texto. El panel y la app del repartidor quedan sobrios: solo animaciones que avisan algo.
- **Letra:** Barlow en todo, sin mayúsculas sostenidas. Barlow Condensed solo en el nombre de la marca y el banner; cada tema puede cambiar la letra del banner.
- **Un solo botón sólido por zona.** En las tarjetas de producto, agregar es un botón redondo discreto.
- **Filas completas:** 5 productos por fila en computadora; en pantallas chicas las filas sueltas se deslizan de lado.
- Modo claro y oscuro en todo, también en el encabezado y el pie.

## Dónde está cada cosa

| Ruta                       | Qué es                                       |
| -------------------------- | -------------------------------------------- |
| `docs/producto/alcance.md` | Qué hace el producto y sus reglas de negocio |
| `docs/adr/`                | Por qué se eligió cada cosa                  |
| `docs/guias/`              | Commits y flujo de trabajo                   |
| `CONTRIBUTING.md`          | Ramas, etiquetas, PRs y versiones            |
