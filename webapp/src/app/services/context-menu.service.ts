import { Injectable, signal } from '@angular/core';
import type { Menu } from '../types/menu';

interface OpenMenu {
  menu: Menu;
  x: number;
  y: number;
}

/** El menú de clic derecho que está abierto. Hay uno solo en toda la página. */
@Injectable({ providedIn: 'root' })
export class ContextMenuService {
  private readonly opened = signal<OpenMenu | null>(null);
  readonly current = this.opened.asReadonly();

  open(event: MouseEvent, menu: Menu) {
    // Mantener apretado en el celular también dispara contextmenu: ahí no hay menú
    if ((event as PointerEvent).pointerType === 'touch') return;
    event.preventDefault();
    this.opened.set({ menu, x: event.clientX, y: event.clientY });
  }

  close() {
    this.opened.set(null);
  }
}
