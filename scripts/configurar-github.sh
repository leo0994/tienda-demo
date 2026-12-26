#!/usr/bin/env bash
# Crea las etiquetas y los milestones del proyecto en GitHub.
# Requiere GitHub CLI con sesión iniciada: gh auth login
# Uso (desde la raíz del repo): bash scripts/configurar-github.sh
set -euo pipefail

echo "→ Etiquetas"
etiqueta() { gh label create "$1" --color "$2" --description "$3" --force; }
etiqueta "tipo: funcionalidad" "1D76DB" "Algo nuevo que ve el usuario"
etiqueta "tipo: error"         "D73A4A" "Algo no funciona como debería"
etiqueta "tipo: tarea"         "BFD4F2" "Configuración, refactor o documentación"
etiqueta "área: tienda"        "C2A35A" "Sitio que ven los clientes"
etiqueta "área: admin"         "C2A35A" "Panel de administración"
etiqueta "área: repartidor"    "C2A35A" "Vista del repartidor"
etiqueta "área: backend"       "5319E7" "Cloud Functions, Firestore y reglas"
etiqueta "área: infra"         "5319E7" "Despliegue, CI, configuración"
etiqueta "prioridad: alta"     "B60205" "Bloquea otras cosas"
etiqueta "pendiente: cliente"  "FBCA04" "Necesita una respuesta del dueño del comercio"

echo "→ Milestones"
milestone() { gh api "repos/{owner}/{repo}/milestones" -f title="$1" -f description="$2" >/dev/null && echo "  $1"; }
milestone "v0.1 · Base"                "Astro + Firebase, login con Google, roles, sistema de diseño"
milestone "v0.2 · Catálogo y compra"   "Productos, secciones, importación Excel, carrito, checkout, pagos"
milestone "v0.3 · Entregas y panel"    "Mapa, tarifas, motos, vista de repartidor, editor de contenido"
milestone "v0.4 · Temas y promociones" "Temas de temporada, promociones, anuncios"
milestone "v1.0 · Demo pública"        "Datos de ejemplo, modo demo, pruebas completas"

echo "Listo."
