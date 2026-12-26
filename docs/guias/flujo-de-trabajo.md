# Flujo de trabajo: del issue al merge

Usamos **GitHub Flow**: una sola rama permanente (`main`) y una rama corta por cada cambio.

```mermaid
gitGraph
    commit id: "chore: iniciar repo"
    branch feat/12-login-google
    checkout feat/12-login-google
    commit id: "feat(auth): botón de Google"
    commit id: "feat(auth): guardar rol"
    checkout main
    merge feat/12-login-google id: "PR #13 (squash)"
    branch fix/15-redondeo-total
    checkout fix/15-redondeo-total
    commit id: "fix(carrito): redondear"
    checkout main
    merge fix/15-redondeo-total id: "PR #16 (squash)"
    commit id: "v0.1.0" tag: "v0.1.0"
```

## Paso a paso

### 1. Crear el issue

En GitHub: **Issues → New issue →** elegí la plantilla. Ponele milestone y etiquetas.
Desde la terminal también se puede:

```bash
gh issue create --title "Login con Google" --label "tipo: funcionalidad" --milestone "v0.1 · Base"
```

### 2. Crear la rama

```bash
git switch main
git pull
git switch -c feat/12-login-google
```

### 3. Trabajar con commits pequeños

```bash
git add src/components/LoginGoogle.tsx
git commit -m "feat(auth): agregar botón para iniciar sesión con Google"
```

`git add -p` te deja elegir qué partes de un archivo entran en el commit: muy útil para separar cambios.

### 4. Subir la rama y abrir el PR

```bash
git push -u origin feat/12-login-google
gh pr create --fill        # o desde la web
```

En la descripción del PR escribí `Closes #12`.

### 5. Revisarte a vos mismo

En la pestaña **Files changed** del PR, leé todo como si lo hubiera escrito otra persona. Es donde más errores vas a encontrar.
Esperá a que las pruebas de GitHub Actions pasen en verde.

### 6. Merge

**Squash and merge** → confirmá → **Delete branch**. Después, en tu compu:

```bash
git switch main
git pull
git branch -d feat/12-login-google
```

## Proteger `main`

En **Settings → Branches → Add branch ruleset** (o *branch protection rule*) para `main`:

- ✅ Require a pull request before merging (sin exigir aprobaciones, porque trabajás solo)
- ✅ Require status checks to pass (cuando exista el workflow de pruebas)
- ✅ Block force pushes

Así no podés hacer push directo a `main` por accidente.

## Organizar el trabajo

- **Milestones**: uno por versión del [Roadmap](../../README.md#roadmap), con fecha.
- **Projects** (tablero): columnas *Por hacer → En progreso → En revisión → Hecho*. Los issues se mueven solos al abrir y cerrar PRs si activás los workflows del tablero.
