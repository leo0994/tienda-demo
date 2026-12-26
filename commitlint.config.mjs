// Se activa cuando exista package.json. Ver docs/guias/commits.md
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      1,
      'always',
      [
        'tienda',
        'carrito',
        'checkout',
        'pagos',
        'entregas',
        'admin',
        'repartidor',
        'catalogo',
        'temas',
        'promos',
        'auth',
        'functions',
        'reglas',
        'infra',
        'docs',
        'deps',
        'adr',
      ],
    ],
    'subject-case': [0],
  },
};
