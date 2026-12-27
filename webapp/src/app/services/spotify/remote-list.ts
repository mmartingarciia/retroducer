import { signal, untracked } from '@angular/core';

/** Una lista que llega de a páginas: se pide una vez y queda en memoria. */
export class RemoteList<T> {
  private readonly loaded = signal<T[]>([]);
  private request: Promise<void> | null = null;
  /** Cambia al vaciarla: lo que estaba llegando ya no va. */
  private version = 0;

  readonly items = this.loaded.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private readonly getPages: () => AsyncIterable<T[]>,
    private readonly describe: (error: unknown) => string,
  ) {}

  /** Termina cuando llegó todo. Si ya se pidió no la vuelve a pedir, salvo que haya fallado. */
  load(): Promise<void> {
    this.request ??= untracked(() => this.fetch());
    return this.request;
  }

  clear() {
    this.version++;
    this.request = null;
    this.loaded.set([]);
    this.loading.set(false);
    this.error.set(null);
  }

  private async fetch() {
    const version = this.version;
    this.loading.set(true);
    this.error.set(null);
    this.loaded.set([]);

    try {
      for await (const page of this.getPages()) {
        if (version !== this.version) return;
        this.loaded.update((all) => [...all, ...page]);
      }
    } catch (error) {
      if (version !== this.version) return;
      this.request = null;
      this.error.set(this.describe(error));
    }
    this.loading.set(false);
  }
}
