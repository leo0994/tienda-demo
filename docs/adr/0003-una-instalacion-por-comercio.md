# ADR-0003: Una instalación por comercio, con la marca como configuración

- **Estado:** Aceptada
- **Fecha:** 2026-12-22

## Contexto

El proyecto nació para un comercio concreto y se convirtió en un producto demo que pueda servir para cualquiera. Hay que decidir cómo atender a varios comercios con el mismo código.

## Opciones consideradas

1. **Multi-tenant (SaaS)**: un solo proyecto y una sola base de datos para todos, separados por `tiendaId`. En contra: cada consulta y cada regla de seguridad tiene que filtrar por tienda, y un error expone datos de otro comercio.
2. **Una instalación por comercio**: un proyecto Firebase por comercio, con el mismo código. En contra: cada despliegue se hace por separado.

## Decisión

**Una instalación por comercio.** Nombre, logo, color de marca, WhatsApp, SINPE, dirección y horarios viven en `config/tienda` en Firestore y se editan desde el panel. Lo propio de una licorera (verificación +18, cédula al entregar) es un módulo que se activa con `vendeAlcohol: true`.

## Consecuencias

- Agregar un comercio es crear un proyecto y cargar su configuración, sin tocar código.
- Los datos de cada comercio quedan aislados y a su nombre.
- Igual se guarda un `sucursalId` en stock, pedidos, motos y usuarios, por si un comercio tiene más de una sucursal.
- Hace falta un script de despliegue que repita los pasos para cada comercio.
