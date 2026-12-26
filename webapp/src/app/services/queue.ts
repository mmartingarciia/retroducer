/**
 * Cola de reproducción. No sabe nada de audio ni de Angular: el reproductor
 * del ESP puede seguir las mismas reglas.
 */
export class Queue<T> {
  private items: T[] = [];
  /** Índices de `items` en el orden en que suenan. */
  private order: number[] = [];
  private position = 0;
  private shuffled = false;

  constructor(private readonly random: () => number = Math.random) {}

  get current(): T | null {
    return this.items[this.order[this.position]] ?? null;
  }

  get upcoming(): T[] {
    return this.order.slice(this.position + 1).map((index) => this.items[index]);
  }

  get isShuffled(): boolean {
    return this.shuffled;
  }

  /** Sin `start` arranca por el primero, o por uno al azar si está en aleatorio. */
  load(items: T[], start?: number) {
    this.items = [...items];
    this.arrange(start ?? (this.shuffled ? Math.floor(this.random() * items.length) : 0));
  }

  /** Avanza y devuelve el tema, o null si ya era el último. */
  next(): T | null {
    return this.skip(1);
  }

  /** Retrocede y devuelve el tema, o null si ya era el primero. */
  prev(): T | null {
    return this.skip(-1);
  }

  /** Salta `steps` lugares. Si se pasa de la cola no se mueve. */
  skip(steps: number): T | null {
    const target = this.position + steps;
    if (target < 0 || target >= this.order.length) return null;
    this.position = target;
    return this.current;
  }

  /** Cambia el orden de lo que falta sin cortar el tema actual. */
  toggleShuffle() {
    this.shuffled = !this.shuffled;
    if (this.items.length) this.arrange(this.order[this.position]);
  }

  private arrange(start: number) {
    const indexes = this.items.map((_, index) => index);
    if (!this.shuffled) {
      this.order = indexes;
      this.position = start;
      return;
    }

    const rest = indexes.filter((index) => index !== start);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    this.order = this.items.length ? [start, ...rest] : [];
    this.position = 0;
  }
}
