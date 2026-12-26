const PALETTES = [
  ['fill-maroon', 'fill-terracotta', 'fill-mustard', 'fill-cream'],
  ['fill-forest', 'fill-olive', 'fill-mustard', 'fill-cream'],
  ['fill-terracotta', 'fill-mustard', 'fill-cream', 'fill-maroon'],
  ['fill-olive', 'fill-cream', 'fill-terracotta', 'fill-maroon'],
  ['fill-maroon', 'fill-mustard', 'fill-terracotta', 'fill-cream'],
  ['fill-mustard', 'fill-maroon', 'fill-terracotta', 'fill-cream'],
];
const PATTERNS = ['circles', 'arches', 'waves', 'mountains', 'halves', 'corner'] as const;

export interface CoverArt {
  pattern: (typeof PATTERNS)[number];
  /** Clases de color: fondo y tres capas. */
  colors: string[];
}

/** FNV-1a, con una mezcla final para que nombres parecidos no den el mismo dibujo. */
function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  return (hash ^ (hash >>> 13)) >>> 0;
}

/** Elige dibujo y colores a partir del texto: el mismo álbum da siempre la misma tapa. */
export function coverArtFor(seed: string): CoverArt {
  const hash = hashText(seed);
  return {
    pattern: PATTERNS[hash % PATTERNS.length],
    colors: PALETTES[Math.floor(hash / PATTERNS.length) % PALETTES.length],
  };
}
