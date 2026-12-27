/**
 * Cola de reproducción. No sabe nada de audio ni de Angular: el reproductor
 * del ESP puede seguir las mismas reglas.
 */
export class Queue<T> {
  private items: T[] = [];
  /** Índices de `items` en el orden en que suenan. */
  private order: number[] = [];
  private position = 0;
  /** Hasta qué lugar de `order` llega lo que se sumó a mano. */
  private addedEnd = 0;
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

  /** Suma después del tema actual y de lo que ya se había sumado, antes del resto de la lista. */
  append(items: T[]) {
    this.insert(items, Math.max(this.position + 1, this.addedEnd));
  }

  /** Suma justo después del tema actual. */
  insertNext(items: T[]) {
    this.insert(items, this.position + 1);
  }

  /** Cambia el orden de lo que falta sin cortar el tema actual. Lo que se sumó sigue primero. */
  toggleShuffle() {
    this.shuffled = !this.shuffled;
    if (!this.items.length) return;

    const added = this.order.slice(this.position + 1, this.addedEnd);
    if (!this.shuffled) added.sort((a, b) => a - b);
    this.arrange(this.order[this.position], added);
  }

  /** Ordena la cola desde `start`. Los de `added` van justo después. */
  private arrange(start: number, added: number[] = []) {
    this.order = this.items.map((_, index) => index).filter((index) => !added.includes(index));
    if (this.shuffled) {
      const rest = this.order.filter((index) => index !== start);
      this.shuffle(rest);
      this.order = this.items.length ? [start, ...rest] : [];
    }
    this.position = Math.max(this.order.indexOf(start), 0);
    this.order.splice(this.position + 1, 0, ...added);
    this.addedEnd = this.position + 1 + added.length;
  }

  /** Mete los temas en ese lugar del orden. En aleatorio los mezcla solo entre ellos. */
  private insert(items: T[], place: number) {
    const before = this.order.slice(this.position + 1, place);
    const last = before.length ? Math.max(...before) : (this.order[this.position] ?? -1);
    const start = last + 1;
    const added = this.insertAt(start, items);
    if (this.shuffled) this.shuffle(added);
    this.order.splice(place, 0, ...added);
    this.addedEnd = Math.max(this.addedEnd, place) + added.length;
  }

  /** Mete los temas en `start`, corre los índices que ya había y devuelve los nuevos. */
  private insertAt(start: number, items: T[]): number[] {
    this.items.splice(start, 0, ...items);
    this.order = this.order.map((index) => (index >= start ? index + items.length : index));
    return items.map((_, i) => start + i);
  }

  private shuffle(indexes: number[]) {
    for (let i = indexes.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
    }
  }
}
