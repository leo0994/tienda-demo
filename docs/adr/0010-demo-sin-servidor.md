# 0010. La demo funciona sin servidor

- **Estado:** aceptada (complementa a la [0004](0004-modo-demo.md))
- **Fecha:** 2026-12-29

## Contexto

La web se publica sola, pero las Cloud Functions, las reglas y el login anónimo se activan a mano. Mientras falte algo de eso, o si un día falla, quien prueba la demo ve "Algo salió mal" justo al hacer el pedido. Una demo que se rompe ahí no sirve como demo.

## Decisión

`entrarDemo()` intenta entrar al servidor. Si falla o tarda más de 6 segundos, la demo sigue **dentro del navegador**:

1. `src/lib/demoLocal.ts` implementa las mismas operaciones que las Functions (`cotizarEnvio`, `crearPedido`, `cambiarEstadoPedido`…).
2. Las reglas de negocio **no se copian**: se importan de `functions/src/negocio`, que es código puro y sin Firebase.
3. La burbuja se guarda en `localStorage`. El evento `storage` avisa a las otras pestañas, así el pedido aparece solo en el panel y en la moto.
4. `src/lib/servidor.ts` es la única puerta: los componentes llaman a `llamar('crearPedido', …)` sin saber quién responde.

## Alternativas

- **Mostrar un mensaje más claro:** honesto, pero la demo seguiría sin funcionar.
- **Demo siempre local:** más simple, pero no mostraría la arquitectura real con Firebase.

## Consecuencias

- **Una tienda real nunca usa este modo.** Solo se activa desde `entrarDemo()`, que depende de `modoDemo`. La regla "el negocio va en Functions" sigue en pie: en el navegador, cualquiera puede cambiar sus propios datos, y aquí eso no importa porque son de ejemplo.
- En modo local los pedidos no se ven desde otro navegador ni otro dispositivo.
- La burbuja vence a las 2 horas sin actividad, igual que en el servidor. Al vencer, se vuelve a intentar con el servidor.
- Si `functions/src/index.ts` cambia cómo arma o mueve un pedido, hay que revisar `demoLocal.ts`.
- La prueba de punta a punta bloquea Firebase y recorre tienda → panel → moto.
