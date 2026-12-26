/** Minúsculas y sin tildes: "Dvořák" -> "dvorak". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Todas las palabras tienen que estar, en cualquier orden y en cualquiera de los campos. */
export function matchesSearch(query: string, fields: (string | null)[]): boolean {
  const text = normalize(fields.filter(Boolean).join(' '));
  return normalize(query)
    .split(/\s+/)
    .every((word) => text.includes(word));
}
