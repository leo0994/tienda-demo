# Paletas de los temas

Cada tema de temporada tiene una paleta para modo claro y otra para modo oscuro, en su archivo de `src/temas/`. De ahí sale el CSS (`cssTemporadas()`), así que **cambiar un color es cambiarlo en un solo lugar**.

## Cómo se diseñaron

Se parte de los colores de los wireframes y se ajustan en **OKLCH**, un espacio de color con tres números:

- **L** (luz): de 0 (negro) a 1 (blanco).
- **C** (croma): cuánto color tiene; 0 es gris.
- **H** (tono): el ángulo del color (≈25 rojo, ≈60 naranja, ≈150 verde, ≈265 azul, ≈300 morado, ≈350 rosado).

La ventaja frente a RGB o HSL es que dos colores con la misma **L** se ven igual de claros. Por eso es fácil armar una escala pareja y predecir el contraste.

Reglas que siguen todas las paletas:

1. **Fondos casi neutros.** Llevan apenas un toque del tono del tema: el script baja la saturación de fondos, bordes y textos (`CALMA`). Así el color fuerte queda para el acento y los productos no compiten con la página.
2. **Superficie un escalón arriba del fondo** (L +0.06 en oscuro), con el mismo tono.
3. **Un acento principal y un segundo acento** (`acento2`) para detalles: el rojo de Navidad, el dorado del Amor, el verde de los tallos del Día de la Madre.
4. **Un "cielo"** de dos tonos (`cielo1` → `cielo2`) para el banner, y un **brillo** para halos y resplandores.
5. **El dorado de la marca no cambia** en ningún tema.

## Contraste

`tests/temas.test.ts` revisa con la fórmula de WCAG 2 que, en los dos modos de cada tema:

- el texto principal tenga al menos **7:1** sobre fondo, superficie y cielo;
- el texto secundario y el de los botones, al menos **4.5:1**;
- el acento se distinga de la superficie (**3:1**).

Si cambiás un color y la prueba falla, te dice qué pareja y cuánto le falta.

## Generar o ajustar colores

`scripts/paletas.py` tiene las paletas escritas en OKLCH, las convierte a hexadecimal y muestra el contraste:

```bash
python3 scripts/paletas.py
```

Copiá los hex que imprime (`/tmp/pal/paletas.json`) al archivo del tema en `src/temas/`.
