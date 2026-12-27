<div align="center">

# 🛒 Tienda Demo

**Tienda en línea autoadministrable para comercios de barrio en Costa Rica**
Mini súper, licorera, panadería o lo que sea: catálogo, pedidos con entrega en moto propia y pagos por SINPE Móvil.

![Estado](https://img.shields.io/badge/estado-demo%20funcional-C2A35A)
![Astro](https://img.shields.io/badge/Astro-BC52EE?logo=astro&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?logo=firebase&logoColor=black)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)

</div>

---

## Tabla de contenido

- [¿Qué es?](#qué-es)
- [Ver la demo](#ver-la-demo)
- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Arquitectura](#arquitectura)
- [Empezar](#empezar)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Documentación](#documentación)
- [Roadmap](#roadmap)
- [Cómo contribuir](#cómo-contribuir)
- [Autor](#autor)

## ¿Qué es?

Una tienda en línea pensada para comercios pequeños que **ya venden por WhatsApp** y quieren dar el salto sin pagar una plataforma mensual ni depender de un programador para el día a día.

- El cliente compra desde el celular, marca su ubicación exacta en el mapa y recibe el pedido con las motos de la tienda, o lo retira en el local.
- El dueño administra productos, precios, secciones, banners, promociones y temas de temporada desde un panel propio.
- Cada comercio tiene **su propia instalación**: su marca, sus colores y sus datos, con el mismo código.

> **Estado:** demo en desarrollo. Los nombres, marcas y productos que aparecen son de ejemplo.

## Ver la demo

🔗 **[demo-tienda.leobarrantes.dev](https://demo-tienda.leobarrantes.dev)**

La demo es **Pulpería El Tico**, un mini súper y licorera ficticio, en español e inglés. En la portada, **Ver demo** abre un selector para elegir qué app probar:

| 🛒 Cliente                                                        | 🗂️ Administración                                  | 🛵 Repartidor                                       |
| ----------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Comprá, marcá tu ubicación en el mapa y pagá con SINPE (simulado) | Confirmá pagos, cambiá precios y revisá las ventas | Mirá tus entregas, abrí la ruta y marcá "entregado" |

Podés cambiar de app en cualquier momento desde la franja de arriba. Probá el recorrido completo: hacé un pedido como cliente, confirmalo como administración y entregalo como repartidor. Todo lo que hagás queda en tu propia burbuja: solo lo ves vos, se borra después de 2 horas sin actividad y lo podés reiniciar cuando querás. Más detalles en el [ADR-0004](docs/adr/0004-modo-demo.md).

### Capturas

| Tienda                                             | Celular (tema de Navidad, modo oscuro)                           | Panel                                                        |
| -------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| ![Inicio de la tienda](docs/capturas/tienda.webp)  | ![Tienda en el celular](docs/capturas/tienda-movil-navidad.webp) | ![Panel: productos](docs/capturas/admin-productos.webp)      |
| ![Sección con filtros](docs/capturas/seccion.webp) | ![Ficha de producto](docs/capturas/producto-movil.webp)          | ![Panel: temas de temporada](docs/capturas/admin-temas.webp) |

## Funcionalidades

| Para los clientes                                         | Para los repartidores                   | Para la administración                                     |
| --------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------- |
| Catálogo por secciones, buscador sin tildes y filtros     | Entregas asignadas en tiempo real       | Pedidos en tiempo real con aviso sonoro                    |
| Ficha con presentaciones (cada una con su código)         | Ruta en Waze o Google Maps              | Detalle del pedido: comprobante, notas internas, historial |
| Carrito compartido entre pestañas                         | Monto a cobrar y método de pago         | Resumen de ventas por día, semana o mes, exportable        |
| Ubicación en el mapa y envío por distancia                | Verificación de cédula si lleva alcohol | Productos: precios, ofertas, agotado, formulario completo  |
| Pago por SINPE Móvil, datáfono o en la tienda             | "No se pudo entregar" con motivo        | Importar y exportar productos en CSV                       |
| Estado del pedido en tiempo real; volver a pedir          |                                         | Secciones, entregas y tarifas, usuarios y roles            |
| Pago rechazado: subir otro comprobante o pagar al recibir |                                         | Temas de temporada en modo claro y oscuro                  |
| Se instala como app (PWA)                                 |                                         |                                                            |

Módulo opcional **"Vende alcohol"**: verificación +18 al entrar y cédula al entregar.

**Todavía pendiente** (marcado `PENDIENTE` en el código): fotos con Cloudinary, motor de promociones, editor de contenido, distancia real de manejo (hoy es aproximada) y algunas reglas que define cada comercio.

## Stack

| Parte             | Tecnología                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- |
| Sitio web         | [Astro](https://astro.build) con islas interactivas en Preact                      |
| Login             | Firebase Authentication (Google)                                                   |
| Base de datos     | Cloud Firestore                                                                    |
| Lógica de negocio | Cloud Functions                                                                    |
| Fotos             | Cloudinary (plan gratuito, solo fotos)                                             |
| Mapas             | Proveedor intercambiable: OpenStreetMap (Leaflet) en la demo, Google Maps opcional |
| Idiomas           | Español e inglés (i18n de Astro)                                                   |
| Pruebas           | Vitest, `@firebase/rules-unit-testing`, Firebase Emulator Suite y Playwright       |

¿Por qué este stack? Ver [docs/adr](docs/adr).

## Arquitectura

```mermaid
flowchart LR
    subgraph Clientes
        W[Sitio web Astro<br/>cliente y admin]
        R[Vista repartidor<br/>web móvil]
        A[App Android<br/>futura]
    end
    subgraph Firebase
        AU[Authentication]
        FN[Cloud Functions<br/>pedidos, precios, stock]
        FS[(Firestore)]
    end
    CL[Cloudinary<br/>fotos]
    MP[Mapas OSM / Google<br/>distancia]

    W --> AU & FN & FS
    R --> AU & FN & FS
    A -.-> FN
    FN --> FS
    FN --> CL
    FN --> MP
```

**Regla de oro:** toda operación con reglas de negocio (crear un pedido, calcular el envío, descontar stock) vive en una Cloud Function, nunca en el navegador.

## Empezar

### Requisitos

| Herramienta                        | Versión                         | Para qué                             |
| ---------------------------------- | ------------------------------- | ------------------------------------ |
| [Node.js](https://nodejs.org)      | 24.12 o superior (ver `.nvmrc`) | Astro, Firebase y las pruebas        |
| [Java (JDK)](https://adoptium.net) | **25 o superior**               | Los emuladores de Firebase lo exigen |
| Git                                | cualquiera reciente             | Control de versiones                 |

No hace falta instalar Firebase CLI globalmente: viene como dependencia del proyecto.

Las Cloud Functions corren en la nube con Node 22 (`functions/package.json`), aunque en tu compu uses Node 24: el runtime lo elige Firebase.

### Instalación

```bash
git clone https://github.com/leo0994/tienda-demo.git
cd tienda-demo
npm install
npm --prefix functions install
cp .env.example .env
```

El `.env.example` ya trae valores para trabajar **solo con emuladores**: el proyecto `demo-tienda` no existe en la nube, y Firebase acepta los proyectos que empiezan con `demo-` sin pedir cuenta ni conexión.

### Desarrollo

En dos terminales:

```bash
npm run emuladores   # Auth, Firestore, Functions y Hosting en local (UI en http://127.0.0.1:4000)
npm run dev          # Astro en http://localhost:4321 → redirige a /es/
```

Con los emuladores corriendo, cargá los datos de ejemplo (unos 100 productos con marcas inventadas):

```bash
npm run semilla
```

Los ves en la UI de los emuladores: http://127.0.0.1:4000/firestore.

### Scripts

| Script                | Qué hace                                                  |
| --------------------- | --------------------------------------------------------- |
| `npm run dev`         | Servidor de desarrollo de Astro                           |
| `npm run build`       | Revisa tipos (`astro check`) y genera el sitio en `dist/` |
| `npm test`            | Pruebas con Vitest                                        |
| `npm run test:reglas` | Pruebas de las reglas de Firestore (levanta el emulador)  |
| `npm run semilla`     | Carga los datos de ejemplo en el emulador                 |
| `npm run lint`        | ESLint                                                    |
| `npm run format`      | Formatea con Prettier                                     |
| `npm run emuladores`  | Firebase Emulator Suite con el proyecto `demo-tienda`     |

### Publicación

La web se publica sola con GitHub Actions en Firebase Hosting (proyecto `tienda-demo-leo`):

| Cuándo              | Dónde                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Cada pull request   | Un enlace de vista previa que el bot comenta en el PR (expira a los 7 días)                                 |
| Cada merge a `main` | [demo-tienda.leobarrantes.dev](https://demo-tienda.leobarrantes.dev) (también en `tienda-demo-leo.web.app`) |

Antes de publicar se corren lint, formato, pruebas y build. La configuración web pública está en `.env.production`; la llave de la cuenta de servicio vive solo en el secret `FIREBASE_SERVICE_ACCOUNT` del repo.

**Functions y reglas de Firestore** se publican a mano, desde tu compu (requieren el plan Blaze):

```bash
npx firebase login
npx firebase deploy --only functions,firestore --project produccion
```

Al hacer commit, `husky` corre `commitlint`: si el mensaje no sigue [Conventional Commits](docs/guias/commits.md), el commit se rechaza.

## Estructura del proyecto

```
tienda-demo/
├── .github/            # Plantillas de issues y PRs, workflows
├── docs/
│   ├── adr/            # Decisiones de arquitectura (por qué elegimos cada cosa)
│   ├── guias/          # Guías de trabajo: commits, ramas, versiones
│   └── producto/       # Alcance, reglas de negocio, wireframes
├── src/
│   ├── components/     # Componentes de Astro y Preact
│   ├── datos/          # Datos de ejemplo de la demo
│   ├── i18n/           # Textos de la interfaz en español e inglés
│   ├── layouts/        # Plantillas de página
│   ├── lib/            # Firebase, modelo de datos y utilidades
│   ├── pages/          # Rutas: /es/... y /en/...
│   └── styles/         # Tokens de diseño
├── functions/          # Cloud Functions (TypeScript)
├── tests/              # Pruebas con Vitest
├── firebase.json       # Hosting, Firestore, Functions y emuladores
├── firestore.rules     # Reglas de seguridad
├── scripts/            # Utilidades: etiquetas de GitHub, cargar datos de ejemplo
├── AGENTS.md / CLAUDE.md  # Contexto para agentes de IA
├── CHANGELOG.md
├── CONTRIBUTING.md
└── README.md
```

## Documentación

| Documento                                                        | Para qué sirve                                             |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| [CONTRIBUTING.md](CONTRIBUTING.md)                               | Cómo trabajar en el repo: ramas, commits, pull requests    |
| [docs/guias/commits.md](docs/guias/commits.md)                   | Guía de Conventional Commits con ejemplos de este proyecto |
| [docs/guias/flujo-de-trabajo.md](docs/guias/flujo-de-trabajo.md) | Del issue al merge, paso a paso                            |
| [docs/adr/](docs/adr)                                            | Registro de decisiones técnicas                            |
| [CHANGELOG.md](CHANGELOG.md)                                     | Qué cambió en cada versión                                 |

## Roadmap

- [x] **v0.1 · Base**: proyecto Astro + Firebase, modo demo, sistema de diseño, las 3 apps
- [x] **v0.2 · Catálogo y compra**: productos, secciones, importación CSV, carrito, checkout y pagos
- [x] **v0.3 · Entregas y panel**: mapa, tarifas, vista de repartidor, resumen de ventas
- [ ] **v0.4 · Temas y promociones**: temas listos; faltan el motor de promos, los anuncios y Cloudinary
- [ ] **v1.0 · Demo pública**: publicar las Functions y probar el recorrido en el dominio

El detalle de cada etapa está en los [milestones](../../milestones) del repo.

## Cómo contribuir

Este proyecto sigue [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) y [GitHub Flow](docs/guias/flujo-de-trabajo.md). Leé [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request.

## Autor

**Leo Barrantes** · Estudiante de Desarrollo de Software, Universidad Cenfotec
[Portafolio](https://leo0994.github.io/Portafolio) · [LinkedIn](https://linkedin.com/in/leo-barrantes)

---

<sub>© 2026 Leo Barrantes. Todos los derechos reservados. Ver [LICENSE](LICENSE).</sub>
