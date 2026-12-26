# Guía de commits

Este repo usa [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/). La idea es que el historial se pueda leer como una lista de cambios, y que más adelante se pueda generar el CHANGELOG solo.

## La forma

```
<tipo>(<alcance>): <descripción>

[cuerpo opcional]

[pie opcional]
```

### Reglas de la primera línea

- **Tipo** en minúscula: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `perf`.
- **Alcance** opcional, entre paréntesis: la parte del sistema que tocás.
- **Descripción** en imperativo, como una orden: "agregar", no "agregué" ni "agregando".
- Sin punto final y en menos de 72 caracteres.

Truco para el imperativo: la frase tiene que completar *"Si aplico este commit, va a…"*.
"…**agregar el botón de WhatsApp**" ✔️ · "…**agregué el botón**" ✖️

## Ejemplos de este proyecto

```
feat(auth): iniciar sesión con Google
feat(carrito): guardar el carrito en el navegador
feat(entregas): calcular el envío por distancia real de manejo
fix(checkout): impedir confirmar fuera del radio de entrega
fix(pagos): mostrar el número SINPE desde la configuración
refactor(catalogo): separar el precio de cada presentación
test(reglas): verificar que un cliente solo lee sus pedidos
docs(adr): registrar la decisión de usar Astro
chore(deps): actualizar firebase a 11.x
ci: correr pruebas en cada pull request
```

## Cuerpo: el porqué

La primera línea dice **qué**. El cuerpo, si hace falta, dice **por qué**. El **cómo** ya está en el código.

```
fix(pagos): rechazar comprobantes con monto distinto al total

El admin podía confirmar un pago SINPE aunque el monto del
comprobante no coincidiera, y el pedido salía con saldo pendiente.

Refs: #34
```

## Pie: referencias y cambios que rompen

- `Refs: #12` enlaza un issue sin cerrarlo.
- `Closes #12` lo cierra cuando el commit llega a `main` (mejor ponerlo en el PR).
- Un cambio que rompe compatibilidad lleva `!` después del tipo y un pie `BREAKING CHANGE:`.

```
feat(catalogo)!: guardar el stock por sucursal

BREAKING CHANGE: el campo `stock` de cada presentación pasa a ser
un mapa `stockPorSucursal`. Hay que migrar los datos existentes.
```

## Commits pequeños

Un commit = un cambio con sentido propio. Si para describirlo necesitás una "y" ("agregar login **y** arreglar el footer"), probablemente son dos commits.

## Plantilla en tu editor

Este repo trae una plantilla en [`.gitmessage`](../../.gitmessage). Para que git la use al hacer `git commit` sin `-m`:

```bash
git config commit.template .gitmessage
```

## Validación automática

Cuando exista el proyecto de Node, vamos a instalar `commitlint` con `husky` para que git rechace un commit que no siga el formato. La configuración ya está en [`commitlint.config.mjs`](../../commitlint.config.mjs):

```bash
npm install --save-dev @commitlint/cli @commitlint/config-conventional husky
npx husky init
echo 'npx --no -- commitlint --edit "$1"' > .husky/commit-msg
```
