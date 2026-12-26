# Cómo contribuir

Aunque hoy trabaje una sola persona, el repo se maneja como si fuera un equipo. Así el historial se entiende solo, los cambios se pueden revisar y deshacer, y cualquiera que llegue después (otra persona, un agente de IA o vos dentro de seis meses) sabe qué pasó y por qué.

## Resumen en 30 segundos

1. Todo trabajo empieza con un **issue**.
2. Cada issue se trabaja en su **rama**, que sale de `main`.
3. Cada commit sigue **Conventional Commits**.
4. La rama vuelve a `main` con un **pull request**, aunque te lo apruebes vos mismo.
5. `main` siempre funciona.

## 1. Issues

- Usá las plantillas: **Funcionalidad**, **Error** o **Tarea**.
- Un issue es una unidad de trabajo que se puede terminar en uno a tres días. Si es más grande, partilo.
- Asignale un **milestone** (la versión en la que entra) y etiquetas.

### Etiquetas

| Etiqueta                                                                              | Uso                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------------- |
| `tipo: funcionalidad`                                                                 | Algo nuevo que ve el usuario                  |
| `tipo: error`                                                                         | Algo que no funciona como debería             |
| `tipo: tarea`                                                                         | Configuración, refactor, documentación        |
| `área: tienda` · `área: admin` · `área: repartidor` · `área: backend` · `área: infra` | Qué parte del sistema toca                    |
| `prioridad: alta`                                                                     | Bloquea otras cosas                           |
| `pendiente: cliente`                                                                  | Necesita una respuesta del dueño del comercio |

## 2. Ramas

Formato: `tipo/numero-descripcion-corta`

```
feat/12-login-google
fix/27-total-carrito-redondeo
docs/5-guia-de-commits
chore/3-configurar-emuladores
```

- Salen siempre de `main` actualizado: `git switch main && git pull && git switch -c feat/12-login-google`.
- Viven poco: idealmente se cierran en el mismo día o en pocos días.
- Se borran después del merge.

## 3. Commits

Resumen (la guía completa con ejemplos está en [docs/guias/commits.md](docs/guias/commits.md)):

```
tipo(alcance): descripción en imperativo y minúscula

Cuerpo opcional: qué y por qué, no cómo.

Refs: #12
```

| Tipo       | Cuándo                                     |
| ---------- | ------------------------------------------ |
| `feat`     | Funcionalidad nueva                        |
| `fix`      | Corrección de un error                     |
| `docs`     | Solo documentación                         |
| `style`    | Formato, sin cambiar lógica                |
| `refactor` | Reorganizar código sin cambiar lo que hace |
| `test`     | Agregar o corregir pruebas                 |
| `chore`    | Mantenimiento: dependencias, configuración |
| `ci`       | Workflows de GitHub Actions                |
| `perf`     | Mejora de rendimiento                      |

Alcances de este proyecto: `tienda`, `carrito`, `checkout`, `pagos`, `entregas`, `admin`, `repartidor`, `catalogo`, `temas`, `promos`, `auth`, `functions`, `reglas`, `infra`, `docs`.

## 4. Pull requests

- Título con el mismo formato de un commit: `feat(auth): iniciar sesión con Google`.
- Completá la plantilla y enlazá el issue con `Closes #12` para que se cierre solo.
- Antes de hacer merge, revisá tu propio diff en GitHub como si fuera de otra persona.
- Usá **Squash and merge**: cada PR queda como un solo commit limpio en `main`.

## 5. Versiones

Seguimos [Versionado Semántico](https://semver.org/lang/es/): `MAYOR.MENOR.PARCHE`.

- `0.x.y` mientras el producto está en desarrollo.
- Cada milestone terminado sube la versión menor (`0.1.0`, `0.2.0`…) y se registra en el [CHANGELOG](CHANGELOG.md).
- Se crea una etiqueta de git y un **Release** en GitHub: `git tag -a v0.1.0 -m "v0.1.0" && git push --tags`.

## 6. Decisiones técnicas

Cuando tomés una decisión que alguien podría cuestionar después (elegir una librería, cambiar el modelo de datos), escribí un ADR en [docs/adr](docs/adr) con la [plantilla](docs/adr/0000-plantilla.md).
