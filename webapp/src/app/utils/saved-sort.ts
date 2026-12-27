import { computed, signal } from '@angular/core';

export interface SortOption<T> {
  label: string;
  /** Sin compare queda el orden en que llegó la lista. */
  compare?: (a: T, b: T) => number;
}

/** El orden elegido para una lista. Se acuerda en este navegador. */
export class SavedSort<T> {
  private readonly index = signal(0);
  private readonly option = computed(() => this.options[this.index()]);

  readonly label = computed(() => this.option().label);

  constructor(
    private readonly key: string,
    private readonly options: SortOption<T>[],
  ) {
    const saved = options.findIndex((option) => option.label === localStorage.getItem(key));
    if (saved > 0) this.index.set(saved);
  }

  /** Pasa al siguiente orden, y del último vuelve al primero. */
  next() {
    this.index.update((index) => (index + 1) % this.options.length);
    localStorage.setItem(this.key, this.label());
  }

  apply(items: T[]): T[] {
    const { compare } = this.option();
    return compare ? [...items].sort(compare) : items;
  }
}

// Uno solo para todas las comparaciones: con miles de temas, crearlo cada vez es lento
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** Alfabético, sin que molesten las tildes ni las mayúsculas, y con el 2 antes que el 10. */
export function compareText(a: string, b: string): number {
  return collator.compare(a, b);
}
