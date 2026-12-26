/** Normaliza para buscar: sin mayúsculas ni tildes ("Pulpería" → "pulperia"). */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** ¿El texto contiene todas las palabras de la búsqueda, en cualquier orden? */
export function coincide(texto: string, busqueda: string): boolean {
  const base = normalizar(texto);
  return normalizar(busqueda)
    .split(/\s+/)
    .filter(Boolean)
    .every((palabra) => base.includes(palabra));
}
